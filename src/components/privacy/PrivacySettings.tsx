"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ShieldCheck, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { PRIVACY_EVENT, PRIVACY_KEY, PRIVACY_OPEN_EVENT, readPrivacyConsent, savePrivacyConsent } from "@/lib/privacy-consent";

const button = "min-h-11 rounded-lg border px-4 py-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ED7606]";
const neutral = button + " border-slate-300 bg-white text-slate-800 hover:bg-slate-50";
const primary = button + " border-[#ED7606] bg-[#ED7606] text-white hover:bg-[#cf6500]";

export function PrivacySettings() {
  const pathname = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const [banner, setBanner] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [tab, setTab] = useState<"categories" | "services">("categories");
  const isPublic = !pathname?.startsWith("/admin") && !pathname?.startsWith("/api");

  useEffect(() => {
    if (!isPublic) return;
    const element = dialog.current;
    const sync = () => setBanner(!readPrivacyConsent());
    const open = () => {
      setAnalytics(readPrivacyConsent()?.analytics ?? false);
      setTab("categories");
      dialog.current?.showModal();
    };
    const storage = (event: StorageEvent) => { if (event.key === PRIVACY_KEY || event.key === null) sync(); };
    sync();
    window.addEventListener(PRIVACY_OPEN_EVENT, open);
    window.addEventListener(PRIVACY_EVENT, sync);
    window.addEventListener("storage", storage);
    return () => {
      window.removeEventListener(PRIVACY_OPEN_EVENT, open);
      window.removeEventListener(PRIVACY_EVENT, sync);
      window.removeEventListener("storage", storage);
      element?.close();
    };
  }, [isPublic]);

  if (!isPublic) return null;
  const save = (allowed: boolean) => {
    savePrivacyConsent(allowed);
    setBanner(false);
    dialog.current?.close();
  };
  const open = () => window.dispatchEvent(new Event(PRIVACY_OPEN_EVENT));

  return <>
    {banner && <section aria-label="Privacy choices" className="fixed inset-x-3 bottom-3 z-[70] mx-auto max-w-5xl rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_8px_48px_rgba(15,23,42,0.18)] md:inset-x-6 md:bottom-6 md:p-6">
      <div className="flex items-center gap-2 font-bold text-slate-900"><ShieldCheck size={20} className="text-[#ED7606]" /> Your privacy choices</div>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">We use essential storage to remember your privacy choices and support core website features. With your permission, we also measure website usage to improve our product information. <Link href="/privacy-policy" target="_blank" rel="noreferrer" className="font-medium text-[#a94311] underline">Privacy Policy</Link></p>
      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        <button className={neutral} onClick={() => save(false)}>Essential only</button>
        <button className={neutral} onClick={open}>Customize settings</button>
        <button className={primary} onClick={() => save(true)}>Accept all</button>
      </div>
    </section>}
    <dialog ref={dialog} aria-labelledby="privacy-title" aria-describedby="privacy-description"
      className="fixed inset-0 m-auto w-[calc(100%_-_24px)] max-w-2xl max-h-[90dvh] overflow-hidden rounded-2xl bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/55">
      <div className="flex max-h-[90dvh] flex-col">
        <header className="shrink-0 px-5 pt-6 sm:px-8">
          <div className="flex items-start justify-between gap-4">
            <h2 id="privacy-title" className="text-2xl font-bold tracking-tight">Privacy Settings</h2>
            <button autoFocus aria-label="Close privacy settings" className="rounded-lg p-2 hover:bg-slate-100" onClick={() => dialog.current?.close()}><X size={22} /></button>
          </div>
          <p id="privacy-description" className="mt-3 text-sm leading-relaxed text-slate-600">Choose how TEAO uses optional technologies on this website. You can update your preferences at any time using Privacy Settings in the footer.</p>
          <Link href="/privacy-policy" target="_blank" rel="noreferrer" className="mt-3 inline-block text-sm font-medium text-[#a94311] underline">Privacy Policy</Link>
          <div className="mt-6 flex border-b border-slate-200">
            {(["categories", "services"] as const).map(value => <button key={value} aria-pressed={tab === value}
              className={`w-1/2 border-b-2 py-3 text-sm font-semibold ${tab === value ? "border-[#ED7606] text-[#a94311]" : "border-transparent text-slate-500"}`}
              onClick={() => setTab(value)}>{value === "categories" ? "Categories" : "Services"}</button>)}
          </div>
        </header>
        <div className="min-h-0 overflow-y-auto px-5 py-5 sm:px-8">
          {tab === "categories" ? <div className="space-y-3">
            <div className="rounded-xl border border-slate-200 p-4">
              <div className="flex items-center justify-between gap-4"><h3 className="font-bold">Essential</h3><span className="text-xs font-semibold text-slate-500">Always active</span></div>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">Privacy preferences, website security and inquiry form verification support core website functions.</p>
              <details className="mt-3 text-sm text-slate-600"><summary className="cursor-pointer font-medium">View details</summary><p className="mt-2">Privacy choices are stored in this browser for 180 days. Cloudflare Turnstile is used on inquiry forms for spam protection and receipt verification.</p></details>
            </div>
            <div className="rounded-xl border border-slate-200 p-4">
              <div className="flex items-center justify-between gap-4">
                <label htmlFor="privacy-analytics" className="font-bold">Analytics</label>
                <button id="privacy-analytics" type="button" role="switch" aria-checked={analytics} aria-label="Allow analytics" onClick={() => setAnalytics(!analytics)}
                  className={`relative h-7 w-12 shrink-0 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ED7606] ${analytics ? "bg-[#ED7606]" : "bg-slate-300"}`}>
                  <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${analytics ? "left-1 translate-x-5" : "left-1"}`} />
                </button>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">Help us understand page visits, product interest and inquiry sources so we can improve the website.</p>
              <details className="mt-3 text-sm text-slate-600"><summary className="cursor-pointer font-medium">View details</summary><p className="mt-2">Optional session storage records a random visit ID and referral information. Collection begins after you accept analytics and stops when you withdraw permission.</p></details>
            </div>
          </div> : <div className="space-y-5 text-sm leading-relaxed text-slate-600">
            <div><h3 className="font-bold text-slate-900">TEAO privacy preferences · Essential</h3><p>Stores your selection on this browser for 180 days.</p></div>
            <div><h3 className="font-bold text-slate-900">Cloudflare Turnstile · Essential</h3><p>Verifies inquiry submissions to help prevent automated abuse.</p></div>
            <div><h3 className="font-bold text-slate-900">Website usage measurement · Analytics</h3><p>TEAO records page views and website interactions only with your permission. Plausible measurement, when configured, follows the same choice.</p></div>
          </div>}
        </div>
        <footer className="grid shrink-0 gap-2 border-t border-slate-200 bg-slate-50 p-5 sm:grid-cols-3 sm:px-8">
          <button className={neutral} onClick={() => save(analytics)}>Save settings</button>
          <button className={neutral} onClick={() => save(false)}>Essential only</button>
          <button className={primary} onClick={() => save(true)}>Accept all</button>
        </footer>
      </div>
    </dialog>
  </>;
}
