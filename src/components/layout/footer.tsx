"use client";

import { tools } from "@/components/products/SelectionTools";
import { PRIVACY_OPEN_EVENT } from "@/lib/privacy-consent";
import Link from "next/link";
import Image from "next/image";
import { Mail } from "lucide-react";
import { usePathname } from "next/navigation";
import { SITE_CONFIG } from "@/lib/constants";
import { stripLocale, withLocale } from "@/lib/i18n";
import { getUiCopy } from "@/lib/i18n-ui";
import { getCategoryUrl } from "@/lib/products";

const FOOTER_LINKS = [
  {
    group: "products",
    links: [
      { key: "gearDampers", href: getCategoryUrl("gear-damper") },
      { key: "axialDampers", href: getCategoryUrl("axial-damper") },
      { key: "gloveBoxDampers", href: getCategoryUrl("glove-box-damper") },
      { key: "latches", href: getCategoryUrl("latch") },
      { key: "otherProducts", href: getCategoryUrl("other") },
    ],
  },
  {
    group: "company",
    links: [
      { key: "aboutTeao", href: "/about" },
      { key: "quality", href: "/quality" },
      { key: "applications", href: "/applications" },
      { key: "news", href: "/news" },
      { key: "contact", href: "/contact" },
    ],
  },
  {
    group: "resources",
    links: [
      { key: "torqueConverter", href: "/torque-converter" },
      { key: "faq", href: "/faq" },
    ],
  },
  {
    group: "globalSites",
    links: [
      { key: "alibabaStore", href: "https://teaodamper.en.alibaba.com/index.html?spm=a2700.shop_cp.88.12.295d66e8YJF94s" },
      { key: "teaoGlobal", href: "https://www.teaoglobal.com/" },
    ],
  },
] as const;

export default function Footer() {
  const pathname = usePathname();
  const { locale } = stripLocale(pathname || "/");
  const copy = getUiCopy(locale);

  return (
    <footer className="bg-[#F0F2F5] text-[#6B7280] text-[13px] border-t border-[#E5E7EB]/60">
      <div className="shell py-7 md:py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 lg:gap-8 pb-6 md:pb-10 border-b border-[#E5E7EB]/60">
          {/* Brand */}
          <div>
            <div className="relative w-[82px] h-7 md:w-[98px] md:h-8 mb-3 md:mb-4">
              <Image
                src="/images/logo-color.webp"
                alt="TEAO"
                fill
                loading="lazy"
                className="object-contain"
                sizes="(max-width: 768px) 82px, 98px"
              />
            </div>
            <p className="text-[#6B7280] leading-relaxed max-w-[240px] text-sm md:text-[13px]">
              {copy.footer.description}
            </p>
            <a
              href={`mailto:${SITE_CONFIG.email}`}
              className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-[#111827] transition-colors hover:text-[#B95708]"
            >
              <Mail size={18} className="shrink-0 text-[#B95708]" aria-hidden />
              {SITE_CONFIG.email}
            </a>
            <div className="flex flex-wrap gap-x-4 gap-y-2 mt-4 md:hidden">
              <Link href={withLocale("/products", locale)} className="hover:text-[#ED7606]">{copy.nav.products}</Link>
              <Link href={withLocale("/quality", locale)} className="hover:text-[#ED7606]">{copy.nav.quality}</Link>
              <Link href={withLocale("/applications", locale)} className="hover:text-[#ED7606]">{copy.nav.applications}</Link>
              <Link href={withLocale("/news", locale)} className="hover:text-[#ED7606]">{copy.nav.news}</Link>
              <Link href={withLocale("/contact", locale)} className="hover:text-[#ED7606]">{copy.nav.contact}</Link>
              <a href="https://www.teaoglobal.com/" target="_blank" rel="noopener noreferrer" className="hover:text-[#ED7606]">{copy.footer.links.teaoGlobal}</a>
            </div>
          </div>

          {/* Links */}
          {FOOTER_LINKS.map(({ group, links }) => (
            <div key={group} className="hidden md:block">
              <h4 className="text-[#111827] font-bold text-sm mb-4 tracking-wide">{copy.footer.groups[group]}</h4>
              <ul className="space-y-2.5">
                {group === "resources" && locale === "en" && tools.map(tool => (
                  <li key={tool.href}><Link className="hover:text-[#ED7606]" href={tool.href}>{tool.label}</Link></li>
                ))}
                {links.map((link) => {
                  const isExternal = link.href.startsWith("http");
                  return (
                    <li key={link.key}>
                      {isExternal ? (
                        <a href={link.href} target="_blank" rel="noopener noreferrer" className="hover:text-[#ED7606] transition-colors">
                          {copy.footer.links[link.key]}
                        </a>
                      ) : (
                        <Link href={withLocale(link.href, locale)} className="hover:text-[#ED7606] transition-colors">
                          {copy.footer.links[link.key]}
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>

        <div className="flex flex-col md:flex-row justify-between gap-2 md:gap-4 pt-5 md:pt-8 text-xs md:text-[13px]">
          <button className="text-left underline hover:text-[#ED7606]" onClick={() => window.dispatchEvent(new Event(PRIVACY_OPEN_EVENT))}>Privacy Settings</button>
          <span>&copy; {new Date().getFullYear()} {SITE_CONFIG.fullName}</span>
          <span className="hidden md:inline">{SITE_CONFIG.address}</span>
        </div>
      </div>
    </footer>
  );
}
