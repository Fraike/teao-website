import { and, asc, eq, lte, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { contactInquiries, inquiryWecomJobs } from "@/db/schema";
import { buildWecomMessage, sendWecomMessage, WecomNotificationError, wecomRetryAt } from "@/lib/inquiry-wecom";

function ready(now: Date) {
  return or(
    and(eq(inquiryWecomJobs.status, "pending"), lte(inquiryWecomJobs.nextAttemptAt, now)),
    and(eq(inquiryWecomJobs.status, "processing"), lte(inquiryWecomJobs.leaseUntil, now)),
  );
}

export async function runInquiryWecomOutbox() {
  const webhook = process.env.WECOM_INQUIRY_WEBHOOK_URL;
  if (!webhook) return 0;
  const due = await db.select({ id: inquiryWecomJobs.id }).from(inquiryWecomJobs)
    .where(ready(new Date())).orderBy(asc(inquiryWecomJobs.nextAttemptAt)).limit(10);
  let processed = 0;
  for (const { id } of due) {
    const now = new Date();
    const [job] = await db.update(inquiryWecomJobs).set({
      status: "processing", leaseUntil: new Date(now.getTime() + 120_000),
      attempts: sql`${inquiryWecomJobs.attempts} + 1`,
    }).where(and(eq(inquiryWecomJobs.id, id), ready(now))).returning();
    if (!job) continue;
    const claim = and(eq(inquiryWecomJobs.id, id), eq(inquiryWecomJobs.status, "processing"),
      eq(inquiryWecomJobs.attempts, job.attempts));
    try {
      if (job.attempts > 4) throw new WecomNotificationError("推送任务中断且已达到重试上限，请核对群消息后手动重试。", false);
      const inquiry = await db.select().from(contactInquiries).where(eq(contactInquiries.id, job.inquiryId)).get();
      if (!inquiry) throw new WecomNotificationError("询盘记录已不存在。", false);
      await sendWecomMessage(webhook, buildWecomMessage(inquiry));
    } catch (error) {
      const retryable = !(error instanceof WecomNotificationError) || error.retryable;
      const nextAttemptAt = retryable ? wecomRetryAt(job.attempts, new Date()) : null;
      await db.update(inquiryWecomJobs).set({
        status: nextAttemptAt ? "pending" : "failed",
        nextAttemptAt: nextAttemptAt ?? now, leaseUntil: null,
        lastError: error instanceof WecomNotificationError ? error.message : "企业微信任务处理失败。",
      }).where(claim);
      processed++;
      continue;
    }
    await db.update(inquiryWecomJobs).set({
      status: "sent", sentAt: new Date(), leaseUntil: null, lastError: null,
    }).where(claim);
    processed++;
  }
  return processed;
}
