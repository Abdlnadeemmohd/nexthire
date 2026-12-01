import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { sendEmail, generateEmailTemplate } from "@/lib/email";
import { SUPPORT_CATEGORIES, ACCOUNT_TYPES } from "@/lib/support/categories";

export const dynamic = "force-dynamic";

// Basic abuse protection: at most 5 requests per IP per hour (per server instance).
const LIMIT = 5;
const WINDOW_MS = 60 * 60 * 1000;
const recent = new Map<string, { count: number; resetAt: number }>();
// Forms submitted faster than this are almost certainly bots.
const MIN_FILL_MS = 3000;

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}

function fail(error: string, status = 400) {
  return NextResponse.json({ success: false, error }, { status });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return fail("Invalid request.");

  const name = String(body.name || "").trim();
  const email = String(body.email || "").trim();
  const subject = String(body.subject || "").trim();
  const message = String(body.message || "").trim();
  const category = SUPPORT_CATEGORIES.find((c) => c.value === body.category);
  const accountType = ACCOUNT_TYPES.find((a) => a.value === body.accountType);

  // Spam checks: hidden honeypot field must stay empty and the form must not be submitted instantly.
  const startedAt = Number(body.startedAt);
  if (body.website || !Number.isFinite(startedAt) || Date.now() - startedAt < MIN_FILL_MS) {
    return fail("Your request could not be sent. Please try again.");
  }

  if (name.length < 2 || name.length > 100) return fail("Please enter your full name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return fail("Please enter a valid email address.");
  if (!accountType) return fail("Please choose your account type.");
  if (!category) return fail("Please choose an issue category.");
  if (subject.length < 3 || subject.length > 150) return fail("Please enter a subject (3–150 characters).");
  if (message.length < 20 || message.length > 5000) return fail("Please describe the issue in 20–5000 characters.");

  const ip = (request.headers.get("x-forwarded-for") || "unknown").split(",")[0].trim();
  const now = Date.now();
  const entry = recent.get(ip);
  if (entry && now < entry.resetAt && entry.count >= LIMIT) {
    return fail("Too many requests from your connection. Please try again in an hour.", 429);
  }

  const inbox = process.env.SUPPORT_INBOX_EMAIL;
  if (!inbox) {
    console.error("[Support] SUPPORT_INBOX_EMAIL is not configured; request not delivered.");
    return fail("The support form is temporarily unavailable. Please try again later.", 503);
  }

  const reference = `NH-${randomBytes(3).toString("hex").toUpperCase()}`;
  const rows: [string, string][] = [
    ["Reference", reference],
    ["Name", name],
    ["Email", email],
    ["Account type", accountType.label],
    ["Category", category.label],
    ["Subject", subject],
  ];
  const html = generateEmailTemplate(
    `Support request ${reference}: ${escapeHtml(subject)}`,
    `${rows.map(([k, v]) => `<strong>${k}:</strong> ${escapeHtml(v)}`).join("<br/>")}<br/><br/>${escapeHtml(message).replace(/\n/g, "<br/>")}`
  );

  const delivered = await sendEmail({
    to: inbox,
    replyTo: email,
    subject: `[NextHire Support ${reference}] ${category.label}: ${subject}`,
    html,
  });
  if (!delivered.success) {
    console.error("[Support] Delivery failed:", delivered.error);
    return fail("We couldn't send your request right now. Please try again in a few minutes.", 502);
  }

  recent.set(ip, entry && now < entry.resetAt ? { count: entry.count + 1, resetAt: entry.resetAt } : { count: 1, resetAt: now + WINDOW_MS });

  // Courtesy copy to the requester; the request is already delivered even if this fails.
  sendEmail({
    to: email,
    subject: `We received your NextHire support request (${reference})`,
    html: generateEmailTemplate(
      "We received your request",
      `Hi ${escapeHtml(name)},<br/><br/>Thanks for contacting NextHire support. Your reference is <strong>${reference}</strong>. Reply to this email if you need to add anything.`,
      "Visit the Help Center",
      "https://www.nexthire.cloud/help"
    ),
  }).catch(() => {});

  return NextResponse.json({ success: true, reference });
}
