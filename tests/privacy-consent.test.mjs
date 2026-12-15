import assert from "node:assert/strict";
import test from "node:test";
import { parsePrivacyConsent } from "../src/lib/privacy-consent.ts";
test("requires a current, explicit preference and expires after 180 days", () => {
  const now = Date.now();
  const valid = { version: 1, analytics: true, savedAt: now };
  assert.equal(parsePrivacyConsent(JSON.stringify(valid), now)?.analytics, true);
  assert.equal(parsePrivacyConsent(JSON.stringify({ ...valid, analytics: false }), now)?.analytics, false);
  for (const value of [null, "invalid", "{}", JSON.stringify({ ...valid, version: 2 }), JSON.stringify({ ...valid, analytics: "true" }), JSON.stringify({ ...valid, savedAt: now - 181 * 86400000 }), JSON.stringify({ ...valid, savedAt: now + 86400000 })]) {
    assert.equal(parsePrivacyConsent(value, now), null);
  }
});
