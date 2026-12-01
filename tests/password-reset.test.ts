/** Password reset link tests. Run with: npm test */
import { test } from "node:test";
import assert from "node:assert/strict";

process.env.PASSWORD_RESET_SECRET = "test-reset-secret";

import { createPasswordResetToken, verifyPasswordResetToken, readPasswordResetToken } from "../src/lib/auth/passwordReset";

const user = { id: "user-1", passwordHash: "salt:hash-v1" };

test("a fresh link is valid for its user", () => {
  const token = createPasswordResetToken(user);
  assert.equal(readPasswordResetToken(token)?.userId, "user-1");
  assert.equal(verifyPasswordResetToken(token, user), true);
});

test("link expires after one hour", () => {
  const token = createPasswordResetToken(user, Date.now() - 61 * 60 * 1000);
  assert.equal(verifyPasswordResetToken(token, user), false);
});

test("link stops working once the password has changed (single use)", () => {
  const token = createPasswordResetToken(user);
  assert.equal(verifyPasswordResetToken(token, { ...user, passwordHash: "salt:hash-v2" }), false);
});

test("link for one user cannot reset another user", () => {
  const token = createPasswordResetToken(user);
  assert.equal(verifyPasswordResetToken(token, { id: "user-2", passwordHash: user.passwordHash }), false);
});

test("tampered or missing tokens are rejected", () => {
  const token = createPasswordResetToken(user);
  const [payload, sig] = token.split(".");
  const otherPayload = Buffer.from(`user-2.${Date.now() + 3600_000}`).toString("base64url");
  assert.equal(verifyPasswordResetToken(`${otherPayload}.${sig}`, { id: "user-2", passwordHash: user.passwordHash }), false);
  assert.equal(verifyPasswordResetToken(`${payload}.AAAA`, user), false);
  assert.equal(verifyPasswordResetToken("", user), false);
  assert.equal(verifyPasswordResetToken("garbage", user), false);
});
