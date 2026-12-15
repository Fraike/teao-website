export const PRIVACY_KEY = "teao_privacy_preferences";
export const PRIVACY_EVENT = "teao:privacy-change";
export const PRIVACY_OPEN_EVENT = "teao:privacy-open";
const lifetime = 180 * 86400000;
type Consent = { version: 1; analytics: boolean; savedAt: number };
let current: Consent | null = null;

export function parsePrivacyConsent(raw: string | null, now = Date.now()): Consent | null {
  try {
    const value = JSON.parse(raw ?? "null");
    return value?.version === 1 && typeof value.analytics === "boolean"
      && typeof value.savedAt === "number" && Number.isFinite(value.savedAt)
      && value.savedAt <= now && now - value.savedAt < lifetime ? value : null;
  } catch { return null; }
}

export function readPrivacyConsent() {
  if (typeof window === "undefined") return null;
  try { current = parsePrivacyConsent(localStorage.getItem(PRIVACY_KEY)); } catch { /* Keep the in-memory choice if storage is unavailable. */ }
  return current;
}

export function analyticsAllowed() {
  return readPrivacyConsent()?.analytics === true;
}

export function savePrivacyConsent(analytics: boolean) {
  current = { version: 1, analytics, savedAt: Date.now() };
  try { localStorage.setItem(PRIVACY_KEY, JSON.stringify(current)); } catch { /* Choice still applies to this page. */ }
  if (!analytics) {
    try {
      sessionStorage.removeItem("teao_sid");
      sessionStorage.removeItem("teao_inquiry_visit");
    } catch { /* Storage can be unavailable. */ }
  }
  window.dispatchEvent(new Event(PRIVACY_EVENT));
  // The optional third-party script owns listeners. Reload to fully unload them on withdrawal.
  if (!analytics && document.querySelector("script[data-teao-plausible]")) window.location.reload();
}
