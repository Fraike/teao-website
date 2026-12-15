"use client";

import { useEffect } from "react";
import { stripLocale } from "@/lib/i18n";
import { usePathname } from "next/navigation";
import { PrivacySettings } from "@/components/privacy/PrivacySettings";
import Header from "./header";
import Footer from "./footer";
import { MediaProtection } from "./MediaProtection";

export function PublicChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith("/admin");

  useEffect(() => {
    document.documentElement.lang = isAdmin ? "zh-CN" : stripLocale(pathname).locale;
  }, [isAdmin, pathname]);

  if (isAdmin) return <>{children}</>;

  return (
    <>
      <MediaProtection />
      <Header />
      <main>{children}</main>
      <Footer />
      <PrivacySettings />
    </>
  );
}
