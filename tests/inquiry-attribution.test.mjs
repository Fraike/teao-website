import assert from "node:assert/strict";
import test from "node:test";
import { getVisitSource, parseInquiryAttribution } from "../src/lib/inquiry-attribution.ts";

test("classifies search, tagged traffic and direct traffic independently", () => {
  const site = "https://teao-damper.com";
  assert.equal(getVisitSource(new URL(site), "https://www.google.co.uk/search?q=private").channel, "organic");
  assert.equal(getVisitSource(new URL(site + "/?utm_source=google&utm_medium=cpc"), "").channel, "paid");
  assert.equal(getVisitSource(new URL(site), "").channel, "direct");
  assert.equal(getVisitSource(new URL(site), "https://www.teao-damper.com/products").channel, "unknown");
});

test("retains only bounded attribution fields and strips URL queries", () => {
  const entry = getVisitSource(new URL("https://teao-damper.com/ja/gear-damper?utm_campaign=show&email=private"), "https://example.com/customer?email=private");
  const result = parseInquiryAttribution({ ...entry, submissionPage: "/ja/contact?private=1", injected: true });
  assert.equal(result.landingPage, "/ja/gear-damper");
  assert.equal(result.submissionPage, "/ja/contact");
  assert.equal(result.locale, "ja");
  assert.equal(result.referrer, "example.com");
  assert.equal(result.campaign, "show");
  assert.equal(result.injected, undefined);
  assert.equal(parseInquiryAttribution(null), null);
});

test("AI referrals require a recognized host or source and paid traffic takes priority", () => {
  const visit = (query, referrer = "") => getVisitSource(new URL("https://teao-damper.com/" + query), referrer);
  for (const domain of ["chatgpt.com", "www.perplexity.ai", "claude.ai", "gemini.google.com", "copilot.microsoft.com", "chat.deepseek.com"]) {
    assert.equal(visit("", "https://" + domain + "/private").channel, "ai");
  }
  assert.equal(visit("?utm_source=chatgpt.com").channel, "ai");
  assert.equal(visit("?utm_source=chatgpt&utm_medium=cpc").channel, "paid");
  assert.equal(visit("", "https://chatgpt.com.example.org").channel, "referral");
  assert.equal(visit("", "https://google.com/search?q=AI").channel, "organic");
});

test("entry page is separate from landing and submission and never stores parameters", () => {
  const visit = { channel: "ai", landingPage: "/news/guide.html", entryPage: "/compare?model=rd-t015", submissionPage: "/contact" };
  assert.equal(parseInquiryAttribution(visit).entryPage, "/compare");
  assert.equal(parseInquiryAttribution({ ...visit, entryPage: "//example.org" }).entryPage, null);
  assert.equal(parseInquiryAttribution({ ...visit, entryPage: undefined }).entryPage, null);
});
