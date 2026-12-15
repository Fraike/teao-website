"use client";

import { useEffect, useRef, useCallback } from "react";
import { usePathname } from "next/navigation";
import { analyticsAllowed, PRIVACY_EVENT } from "@/lib/privacy-consent";
import { captureInquiryVisit, resetInquiryVisit } from "@/lib/inquiry-attribution";

const SESSION_KEY = "teao_sid";
const EVENTS = ["product_click", "scene_click", "cta_click", "category_click", "search", "search_open", "search_result_click", "form_submit"] as const;
const EXCLUDED_PATH_PREFIXES = ["/admin", "/api"];

function shouldTrackPath(pathname: string | null) {
  if (!pathname) return false;
  return !EXCLUDED_PATH_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export function getSessionId(): string {
  if (typeof window === "undefined") return "";
  let sid: string | null = null;
  try { sid = sessionStorage.getItem(SESSION_KEY); } catch { return ""; }
  if (!sid) {
    sid = crypto.randomUUID();
    try { sessionStorage.setItem(SESSION_KEY, sid); } catch { return ""; }
  }
  return sid;
}

function sendEvent(payload: Record<string, unknown>) {
  if (typeof navigator === "undefined" || !analyticsAllowed()) return;
  const body = JSON.stringify({ ...payload, sessionId: getSessionId() });
  if (navigator.sendBeacon) {
    navigator.sendBeacon("/api/analytics/event", new Blob([body], { type: "application/json" }));
  } else {
    fetch("/api/analytics/event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    });
  }
}

export function AnalyticsProvider({ children, plausibleDomain }: { children: React.ReactNode; plausibleDomain?: string }) {
  const pathname = usePathname();
  const trackedRef = useRef(false);

  useEffect(() => {
    const sync = () => {
      if (!analyticsAllowed() || !shouldTrackPath(pathname)) {
        trackedRef.current = false;
        resetInquiryVisit();
        try {
          sessionStorage.removeItem("teao_sid");
          sessionStorage.removeItem("teao_inquiry_visit");
        } catch { /* Optional browser storage may be unavailable. */ }
        if (document.querySelector("script[data-teao-plausible]")) window.location.reload();
        return;
      }
      captureInquiryVisit();
      if (!trackedRef.current || window.__teao_last_path !== pathname) {
        window.__teao_last_path = pathname ?? undefined;
        trackedRef.current = true;
        sendEvent({ event: "page_view", page: pathname });
      }
      if (plausibleDomain && !document.querySelector("script[data-teao-plausible]")) {
        const script = document.createElement("script");
        script.defer = true;
        script.dataset.domain = plausibleDomain;
        script.dataset.teaoPlausible = "true";
        script.src = "https://plausible.io/js/script.js";
        document.head.appendChild(script);
      }
    };
    sync();
    window.addEventListener(PRIVACY_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(PRIVACY_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [pathname, plausibleDomain]);

  // Click delegation
  const handleClick = useCallback((e: MouseEvent) => {
    const target = e.target as HTMLElement;
    if (!shouldTrackPath(pathname)) return;
    const el = target.closest("[data-analytics-event]") as HTMLElement | null;
    if (!el) return;

    const event = el.dataset.analyticsEvent;
    if (!event || !EVENTS.includes(event as typeof EVENTS[number])) return;

    sendEvent({
      event,
      page: pathname,
      targetType: el.dataset.analyticsTargetType || null,
      targetId: el.dataset.analyticsTargetId || null,
      source: el.dataset.analyticsSource || null,
    });
  }, [pathname]);

  // Custom event listener for programmatic tracking (e.g., form submissions)
  useEffect(() => {
    const handler = (e: Event) => {
      if (!shouldTrackPath(window.location.pathname)) return;
      const detail = (e as CustomEvent).detail;
      if (detail && typeof detail === "object") {
        sendEvent(detail);
      }
    };
    window.addEventListener("teao:track", handler);
    return () => window.removeEventListener("teao:track", handler);
  }, []);

  useEffect(() => {
    document.addEventListener("click", handleClick, { passive: true });
    return () => document.removeEventListener("click", handleClick);
  }, [handleClick]);

  return <>{children}</>;
}

declare global {
  interface Window {
    __teao_last_path?: string;
  }
}
