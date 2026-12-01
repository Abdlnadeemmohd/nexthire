/** Encryption and TOTP tests. Run with: npm test */
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "crypto";

process.env.SECRETS_ENCRYPTION_KEY = randomBytes(32).toString("base64");

import { encryptSecret, decryptSecret, secretHint } from "../src/lib/ai/secrets";
import { base32Encode, totpCode, verifyTotp } from "../src/lib/auth/totp";

test("secrets round-trip and use a fresh IV each time", () => {
  const a = encryptSecret("sk-test-123456");
  const b = encryptSecret("sk-test-123456");
  assert.notEqual(a, b);
  assert.equal(decryptSecret(a), "sk-test-123456");
  assert.ok(!a.includes("sk-test"));
});

test("tampered ciphertext is rejected", () => {
  const parts = encryptSecret("refresh-token-value").split(".");
  parts[3] = parts[3].slice(0, -2) + (parts[3].endsWith("A") ? "BB" : "AA");
  assert.throws(() => decryptSecret(parts.join(".")));
});

test("wrong key cannot decrypt", () => {
  const sealed = encryptSecret("secret");
  process.env.SECRETS_ENCRYPTION_KEY = randomBytes(32).toString("base64");
  assert.throws(() => decryptSecret(sealed));
});

test("hint reveals only the last 4 characters", () => {
  assert.equal(secretHint("sk-ant-api03-abcdefgh"), "…efgh");
});

// RFC 6238 Appendix B test vectors (SHA1, secret "12345678901234567890", 8 digits)
test("TOTP matches RFC 6238 test vectors", () => {
  const secret = base32Encode(Buffer.from("12345678901234567890"));
  const vectors: [number, string][] = [
    [59, "94287082"], [1111111109, "07081804"], [1111111111, "14050471"],
    [1234567890, "89005924"], [2000000000, "69279037"], [20000000000, "65353130"],
  ];
  for (const [t, code] of vectors) assert.equal(totpCode(secret, t * 1000, 8), code, `t=${t}`);
});

test("TOTP verification accepts ±1 step, rejects others and bad input", () => {
  const secret = base32Encode(randomBytes(20));
  const now = Date.now();
  assert.equal(verifyTotp(secret, totpCode(secret, now), now), true);
  assert.equal(verifyTotp(secret, totpCode(secret, now - 30_000), now), true);
  assert.equal(verifyTotp(secret, totpCode(secret, now - 120_000), now), false);
  assert.equal(verifyTotp(secret, "12345", now), false);
  assert.equal(verifyTotp(secret, "abcdef", now), false);
});
