type Inquiry = {
  id: number; name: string; email: string; company: string | null; phone: string | null;
  country: string | null; productInterest: string | null; message: string; createdAt: Date | null;
};

function truncateUtf8(value: string, bytes: number) {
  let result = "";
  let length = 0;
  for (const character of value) {
    length += Buffer.byteLength(character, "utf8");
    if (length > bytes) break;
    result += character;
  }
  return result;
}

export function buildWecomMessage(inquiry: Inquiry) {
  const line = (value: string) => truncateUtf8(value.replace(/[\r\n\t]+/g, " "), 100);
  const fields = [
    ["客户", inquiry.name], ["公司", inquiry.company], ["邮箱", inquiry.email],
    ["电话", inquiry.phone], ["国家", inquiry.country], ["产品", inquiry.productInterest],
  ].filter(([, value]) => value).map(([label, value]) => `${label}：${line(value!)}`);
  const time = inquiry.createdAt?.toLocaleString("zh-CN", { timeZone: "Asia/Shanghai", hour12: false }) ?? "未记录";
  const header = ["TEAO 国际独立站｜新询盘", `询盘编号：#${inquiry.id}`, `提交时间：${time}`, ...fields, "需求："].join("\n");
  const footer = `\n后台查看：https://teao-damper.com/admin/inquiries#inquiry-${inquiry.id}`;
  const budget = 2048 - Buffer.byteLength(header + "\n" + footer, "utf8");
  const suffix = "…（后台查看全文）";
  const message = Buffer.byteLength(inquiry.message, "utf8") <= budget
    ? inquiry.message
    : truncateUtf8(inquiry.message, budget - Buffer.byteLength(suffix, "utf8")) + suffix;
  return header + "\n" + message + footer;
}

export function wecomRetryAt(attempts: number, now: Date) {
  const delay = [60_000, 300_000, 900_000][attempts - 1];
  return delay === undefined ? null : new Date(now.getTime() + delay);
}

export class WecomNotificationError extends Error {
  readonly retryable: boolean;
  constructor(message: string, retryable: boolean) {
    super(message);
    this.retryable = retryable;
  }
}

export async function sendWecomMessage(webhook: string, content: string, send: typeof fetch = fetch) {
  let url: URL;
  try {
    url = new URL(webhook);
  } catch {
    throw new WecomNotificationError("企业微信机器人地址配置无效。", false);
  }
  if (url.origin !== "https://qyapi.weixin.qq.com" || url.pathname !== "/cgi-bin/webhook/send"
    || !url.searchParams.get("key") || url.username || url.password) {
    throw new WecomNotificationError("企业微信机器人地址配置无效。", false);
  }
  try {
    const response = await send(url, {
      method: "POST",
      redirect: "error",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ msgtype: "text", text: { content } }),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) {
      throw new WecomNotificationError("企业微信接口请求失败。", response.status === 429 || response.status >= 500);
    }
    const result: unknown = await response.json();
    const code = result && typeof result === "object" && "errcode" in result ? result.errcode : undefined;
    if (code === 0) return;
    if (code === -1 || code === 45009) {
      throw new WecomNotificationError("企业微信繁忙或限流，等待重试。", true);
    }
    // Provider messages can contain request details. Only store our own error text.
    throw new WecomNotificationError("企业微信拒绝推送，请检查机器人配置。", false);
  } catch (error) {
    if (error instanceof WecomNotificationError) throw error;
    throw new WecomNotificationError("企业微信请求超时或响应异常，等待重试。", true);
  }
}
