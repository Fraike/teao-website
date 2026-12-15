import assert from "node:assert/strict";
import { test } from "node:test";
import { buildWecomMessage, sendWecomMessage, wecomRetryAt } from "../src/lib/inquiry-wecom.ts";

const inquiry = {
  id: 15, name: "Alice", email: "alice@example.com", company: null, phone: null,
  country: "Germany", productInterest: "Gear / Rotary Damper",
  message: "Torque 20–150 gf.cm", createdAt: new Date("2026-11-26T01:00:00Z"),
};
test("Chinese notification preserves customer text and a usable detail link within 2048 bytes", () => {
  const text = buildWecomMessage({ ...inquiry, name: "客".repeat(250), message: "需求😀".repeat(3000) });
  assert.ok(Buffer.byteLength(text, "utf8") <= 2048);
  assert.ok(text.startsWith("TEAO 国际独立站｜新询盘"));
  assert.ok(text.includes("2026/11/26"));
  assert.ok(text.includes("09:00"));
  assert.ok(text.includes("/admin/inquiries#inquiry-15"));
  assert.ok(text.includes("后台查看全文"));
  assert.ok(!text.includes("公司"));
  assert.ok(!text.includes("�"));
  assert.ok(buildWecomMessage(inquiry).includes(inquiry.message));
});
test("automatic retry allows four total attempts", () => {
  const now = new Date(0);
  assert.equal(wecomRetryAt(1, now)?.getTime(), 60000);
  assert.equal(wecomRetryAt(2, now)?.getTime(), 300000);
  assert.equal(wecomRetryAt(3, now)?.getTime(), 900000);
  assert.equal(wecomRetryAt(4, now), null);
});
test("only business success counts and failures expose no credentials", async () => {
  const webhook = "https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=test-secret";
  const fake = (status, body) => async (_url, options) => {
    assert.equal(options.redirect, "error");
    assert.deepEqual(JSON.parse(options.body).text, { content: "test" });
    return new Response(JSON.stringify(body), { status });
  };
  await sendWecomMessage(webhook, "test", fake(200, { errcode: 0 }));
  for (const [status, code, retryable] of [[200, 93000, false], [200, 45009, true], [500, 0, true], [429, 0, true]]) {
    await assert.rejects(sendWecomMessage(webhook, "test", fake(status, { errcode: code, errmsg: webhook })),
      error => error.retryable === retryable && !error.message.includes("test-secret"));
  }
  await assert.rejects(sendWecomMessage(webhook, "test", async () => { throw new Error(webhook); }),
    error => error.retryable && !error.message.includes("test-secret"));
  await assert.rejects(sendWecomMessage("https://example.com/?key=test-secret", "test", fake(200, { errcode: 0 })),
    error => !error.retryable && !error.message.includes("test-secret"));
});

test("worker claims once, retries safely, recovers expired leases and never backfills", async () => {
  const { createRequire } = await import("node:module");
  const { readFileSync, mkdtempSync, rmSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const directory = mkdtempSync(join(tmpdir(), "teao-wecom-test-"));
  const require = createRequire(import.meta.url);
  const ts = require("typescript");
  const { createClient } = require("@libsql/client");
  const { drizzle } = require("drizzle-orm/libsql");
  function load(path, overrides = {}) {
    const source = readFileSync(new URL(path, import.meta.url), "utf8");
    const compiled = ts.transpileModule(source, { compilerOptions: {
      module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
    } }).outputText;
    const module = { exports: {} };
    new Function("require", "module", "exports", compiled)(
      name => Object.hasOwn(overrides, name) ? overrides[name] : require(name), module, module.exports);
    return module.exports;
  }
  const schema = load("../src/db/schema.ts");
  const client = createClient({ url: "file:" + join(directory, "test.db") });
  const db = drizzle(client, { schema });
  const worker = load("../src/lib/inquiry-wecom-outbox.ts", {
    "@/db": { db }, "@/db/schema": schema,
    "@/lib/inquiry-wecom": await import("../src/lib/inquiry-wecom.ts"),
  });
  const originalFetch = globalThis.fetch;
  const originalWebhook = process.env.WECOM_INQUIRY_WEBHOOK_URL;
  try {
    await client.executeMultiple(`
      CREATE TABLE contact_inquiries (
        id INTEGER PRIMARY KEY, name TEXT, email TEXT, company TEXT, phone TEXT, country TEXT,
        product_interest TEXT, annual_volume TEXT, message TEXT, created_at INTEGER,
        submission_key TEXT, attribution TEXT, quality TEXT, status TEXT, first_human_reply_at INTEGER
      );
      INSERT INTO contact_inquiries (id,name,email,message,created_at)
      VALUES (15,'Alice','alice@example.com','Test',1795654800);
    `);
    await client.executeMultiple(readFileSync(new URL("../scripts/migrations/005-inquiry-wecom.sql", import.meta.url), "utf8"));
    let calls = 0;
    globalThis.fetch = async () => { calls++; return new Response('{"errcode":0}'); };
    process.env.WECOM_INQUIRY_WEBHOOK_URL = "https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=test-secret";
    assert.equal(await worker.runInquiryWecomOutbox(), 0);
    await db.insert(schema.inquiryWecomJobs).values({
      id: "job-15", inquiryId: 15, createdAt: new Date(), nextAttemptAt: new Date(0),
    });
    await assert.rejects(db.insert(schema.inquiryWecomJobs).values({
      id: "duplicate", inquiryId: 15, createdAt: new Date(), nextAttemptAt: new Date(0),
    }));
    await Promise.all([worker.runInquiryWecomOutbox(), worker.runInquiryWecomOutbox()]);
    assert.equal(calls, 1);
    let job = () => db.select().from(schema.inquiryWecomJobs).get();
    assert.equal((await job()).status, "sent");
    await worker.runInquiryWecomOutbox();
    assert.equal(calls, 1);

    const { eq } = require("drizzle-orm");
    const reset = values => db.update(schema.inquiryWecomJobs).set(values)
      .where(eq(schema.inquiryWecomJobs.id, "job-15"));
    await reset({ status: "processing", attempts: 1, leaseUntil: new Date(Date.now() + 60000) });
    await worker.runInquiryWecomOutbox();
    assert.equal(calls, 1);
    await reset({ leaseUntil: new Date(0) });
    await worker.runInquiryWecomOutbox();
    assert.equal(calls, 2);
    assert.equal((await job()).status, "sent");

    globalThis.fetch = async () => { calls++; throw new Error("test-secret"); };
    await reset({ status: "pending", attempts: 0, nextAttemptAt: new Date(0) });
    await worker.runInquiryWecomOutbox();
    assert.equal((await job()).status, "pending");
    assert.ok((await job()).nextAttemptAt.getTime() > Date.now());
    assert.ok(!(await job()).lastError.includes("test-secret"));
    await reset({ status: "processing", attempts: 4, leaseUntil: new Date(0) });
    const before = calls;
    await worker.runInquiryWecomOutbox();
    assert.equal((await job()).status, "failed");
    assert.equal(calls, before);

    globalThis.fetch = async () => new Response('{"errcode":93000,"errmsg":"test-secret"}');
    await reset({ status: "pending", attempts: 0, nextAttemptAt: new Date(0) });
    await worker.runInquiryWecomOutbox();
    assert.equal((await job()).status, "failed");
    delete process.env.WECOM_INQUIRY_WEBHOOK_URL;
    await reset({ status: "pending", nextAttemptAt: new Date(0) });
    assert.equal(await worker.runInquiryWecomOutbox(), 0);

    // Exercise the normal public entry point with a real transaction and database.
    await client.executeMultiple(readFileSync(new URL("../scripts/migrations/002-inquiries.sql", import.meta.url), "utf8")
      .slice(readFileSync(new URL("../scripts/migrations/002-inquiries.sql", import.meta.url), "utf8").indexOf("CREATE TABLE inquiry_drafts")));
    await client.execute("CREATE UNIQUE INDEX submission_key_unique ON contact_inquiries(submission_key)");
    const route = load("../src/app/api/contact/route.ts", {
      "@/db": { db }, "@/db/schema": schema,
      "@/lib/email": { inquiryMailbox: "info@example.com", inquiryMail: (to, subject, text) => ({ to, subject, text }) },
      "@/lib/inquiry-challenge": { verifyInquiryChallenge: async () => false },
      "@/lib/inquiry-attribution": { parseInquiryAttribution: () => null },
      "@/lib/inquiry-outbox": {
        newInquiryMailJob: (inquiryId, kind, payload) => ({
          id: crypto.randomUUID(), inquiryId, kind, payload: JSON.stringify(payload),
          createdAt: new Date(), nextAttemptAt: new Date(),
        }),
      },
      "@/lib/rate-limit": { getClientIP: () => "127.0.0.1", checkRateLimit: () => ({ allowed: true }) },
    });
    const submit = (key, values = {}) => route.POST(new Request("https://teao-damper.com/api/contact", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Test", email: "test@example.com", message: "Testing only",
        privacyAccepted: true, captchaAnswer: "ABCD", captchaToken: btoa("ABCD"), submissionKey: key, ...values }),
    }));
    process.env.WECOM_INQUIRY_WEBHOOK_URL = "https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=test-secret";
    assert.equal((await submit("enabled-inquiry-001")).status, 201);
    assert.equal((await submit("enabled-inquiry-001")).status, 201);
    const count = async table => Number((await client.execute("SELECT count(*) AS count FROM " + table)).rows[0].count);
    assert.equal(await count("inquiry_wecom_jobs"), 2);
    assert.equal((await submit("rejected-inquiry-001", { website: "spam" })).status, 400);
    assert.equal(await count("inquiry_wecom_jobs"), 2);
    delete process.env.WECOM_INQUIRY_WEBHOOK_URL;
    assert.equal((await submit("disabled-inquiry-001")).status, 201);
    assert.equal(await count("inquiry_wecom_jobs"), 2);
    assert.ok(await count("inquiry_mail_jobs") >= 2);
    process.env.WECOM_INQUIRY_WEBHOOK_URL = "https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=test-secret";
    // A failure after the WeCom insert must roll back the inquiry and its task.
    await client.execute("CREATE TRIGGER reject_test_mail BEFORE INSERT ON inquiry_mail_jobs BEGIN SELECT RAISE(ABORT, 'fixture'); END");
    const countBefore = await count("contact_inquiries");
    const oldError = console.error;
    console.error = () => {};
    try {
      assert.equal((await submit("rollback-inquiry-001")).status, 500);
    } finally { console.error = oldError; }
    assert.equal(await count("contact_inquiries"), countBefore);
    assert.equal(await count("inquiry_wecom_jobs"), 2);

    let signedIn = false;
    const admin = load("../src/app/api/admin/inquiries/route.ts", {
      "@/db": { db }, "@/db/schema": schema,
      "@/lib/admin-labels": { adminErrorLabel: (_message, fallback) => fallback },
      "@/lib/auth": { getSession: async () => signedIn ? { username: "tester" } : null },
      "@/lib/email": {}, "@/lib/inquiry-draft": {}, "@/lib/inquiry-mail-policy": {},
      "@/lib/inquiry-outbox": {},
    });
    const retryRequest = (id, jobId, origin = "https://teao-damper.com") => new Request("https://teao-damper.com/api/admin/inquiries", {
      method: "PATCH", headers: { "content-type": "application/json", origin },
      body: JSON.stringify({ id, jobId, action: "retry-wecom" }),
    });
    assert.equal((await admin.PATCH(retryRequest(15, "job-15"))).status, 401);
    signedIn = true;
    assert.equal((await admin.PATCH(retryRequest(15, "job-15", "https://example.com"))).status, 403);
    await reset({ status: "failed", attempts: 4 });
    assert.equal((await admin.PATCH(retryRequest(16, "job-15"))).status, 409);
    assert.equal((await admin.PATCH(retryRequest(15, "job-15"))).status, 200);
    assert.equal((await job()).status, "pending");
    assert.equal((await job()).attempts, 0);
    assert.equal((await admin.PATCH(retryRequest(15, "job-15"))).status, 409);

    const internal = load("../src/app/api/internal/inquiry-wecom/run/route.ts", {
      "@/lib/inquiry-wecom-outbox": { runInquiryWecomOutbox: async () => 1 },
    });
    const oldSecret = process.env.TEAO_JOBS_SECRET;
    process.env.TEAO_JOBS_SECRET = "fixture-internal-secret";
    try {
      assert.equal((await internal.POST(new Request("http://localhost/run", { method: "POST" }))).status, 401);
      const authorized = await internal.POST(new Request("http://localhost/run", {
        method: "POST", headers: { authorization: "Bearer fixture-internal-secret" },
      }));
      assert.equal(authorized.status, 200);
      assert.deepEqual(await authorized.json(), { processed: 1 });
    } finally {
      if (oldSecret === undefined) delete process.env.TEAO_JOBS_SECRET;
      else process.env.TEAO_JOBS_SECRET = oldSecret;
    }
  } finally {
    globalThis.fetch = originalFetch;
    if (originalWebhook === undefined) delete process.env.WECOM_INQUIRY_WEBHOOK_URL;
    else process.env.WECOM_INQUIRY_WEBHOOK_URL = originalWebhook;
    client.close();
    rmSync(directory, { recursive: true, force: true });
  }
});
