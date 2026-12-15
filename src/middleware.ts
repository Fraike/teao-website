import { stripLocale } from "@/lib/i18n";
import { CATEGORIES } from "@/lib/constants";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const LOCAL_HOST = /^(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?$/;
const PROTECTED_ASSET_EXTENSIONS = /\.(?:avif|gif|jpe?g|mp4|pdf|png|svg|webm|webp)$/i;
const PROTECTED_ASSET_PATHS = ["/images/", "/video/", "/remark/"];
const BLOCKED_CRAWLER_PATTERNS = [
  /bytespider/i,
  /dotbot/i,
  /httrack/i,
  /mj12bot/i,
  /python-requests/i,
  /scrapy/i,
];

function getAllowedRefererHosts(request: NextRequest) {
  const currentHost = request.nextUrl.host;
  const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://teao-damper.com";
  const hosts = new Set([currentHost, "localhost:3000", "localhost:3001"]);

  // Next normalizes loopback IPs to localhost, while browsers keep the original host.
  const localHost = request.headers.get("host");
  if (request.nextUrl.hostname === "localhost" && localHost &&
      LOCAL_HOST.test(localHost)) {
    hosts.add(localHost);
  }

  try {
    const siteHost = new URL(configuredSiteUrl).host;
    hosts.add(siteHost);
    if (siteHost.startsWith("www.")) {
      hosts.add(siteHost.slice(4));
    } else {
      hosts.add(`www.${siteHost}`);
    }
  } catch {
    hosts.add("teao-damper.com");
    hosts.add("www.teao-damper.com");
  }

  return hosts;
}

function isProtectedAsset(pathname: string) {
  return (
    PROTECTED_ASSET_PATHS.some((prefix) => pathname.startsWith(prefix)) &&
    PROTECTED_ASSET_EXTENSIONS.test(pathname)
  );
}

function isAllowedAssetReferer(request: NextRequest) {
  const referer = request.headers.get("referer");
  if (!referer) return true;

  try {
    const refererHost = new URL(referer).host;
    return getAllowedRefererHosts(request).has(refererHost);
  } catch {
    return false;
  }
}

function isBlockedCrawler(request: NextRequest) {
  const userAgent = request.headers.get("user-agent") || "";
  return BLOCKED_CRAWLER_PATTERNS.some((pattern) => pattern.test(userAgent));
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (isBlockedCrawler(request)) {
    return new NextResponse("Automated mirroring is not allowed.", { status: 403 });
  }

  if (isProtectedAsset(pathname) && !isAllowedAssetReferer(request)) {
    return new NextResponse("Asset hotlinking is not allowed.", { status: 403 });
  }

  // Middleware needs an absolute URL. Never use the upstream origin for public redirects.
  const { search, searchParams } = request.nextUrl;
  const { locale, path } = stripLocale(pathname);
  let target: string | undefined;
  if (/^\/(?:ja\/|de\/)?news\/[^/]+$/.test(pathname) && !pathname.endsWith(".html")) {
    target = pathname + ".html" + search;
  } else if (pathname === "/latches") {
    target = "/latch" + search;
  } else if (locale !== "en" && searchParams.has("page") &&
      (path === "/products" || CATEGORIES.some(({ slug }) => path === "/" + slug))) {
    // The Japanese and German catalogs display all models on one page.
    const remaining = new URLSearchParams(searchParams);
    remaining.delete("page");
    target = pathname + (remaining.size ? "?" + remaining : "");
  } else if (pathname === "/products" && searchParams.has("category")) {
    const category = CATEGORIES.find((c) => c.slug === searchParams.get("category"));
    const remaining = new URLSearchParams(searchParams);
    remaining.delete("category");
    target = "/" + (category?.slug ?? "products") + (remaining.size ? "?" + remaining : "");
  }
  if (target) {
    const host = request.headers.get("host") ?? "";
    const local = LOCAL_HOST.test(host) && LOCAL_HOST.test(request.headers.get("x-forwarded-host") ?? host) && request.nextUrl.protocol === "http:";
    const origin = local ? `http://${host}` : process.env.NEXT_PUBLIC_SITE_URL || "https://teao-damper.com";
    return NextResponse.redirect(new URL(target, origin), 301);
  }

  const headers = new Headers(request.headers);
  headers.set("x-teao-lang", pathname.startsWith("/admin") ? "zh-CN" : locale);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
