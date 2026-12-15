import Link from "next/link";
import { ArrowRight, BookOpen, Columns3, Route } from "lucide-react";

export const tools = [
  { href: "/selection-guide", label: "Selection guide", icon: Route },
  { href: "/glossary", label: "Damper glossary", icon: BookOpen },
  { href: "/compare", label: "Compare models", icon: Columns3 },
];

export function SelectionTools({ category, current }: { category?: string; current?: string }) {
  return (
    <nav aria-label="Product resources" className="mt-4 flex flex-wrap gap-x-6 gap-y-3 text-sm font-semibold">
      {tools.map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href === "/compare" && category ? href + "?category=" + category : href}
          aria-current={current === href ? "page" : undefined}
          className="flex items-center gap-2 text-slate-600 hover:text-orange-700 aria-[current]:text-orange-700">
          <Icon size={16} aria-hidden />{label}
        </Link>
      ))}
    </nav>
  );
}

export function ToolHeading({ path, title, intro }: { path: string; title: string; intro: string }) {
  return (
    <header className="mb-9 border-b border-slate-200 pb-6">
      <Link href="/products" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-orange-700">
        <ArrowRight className="rotate-180" size={15} /> Product catalog
      </Link>
      <h1 className="mt-5 text-4xl font-black tracking-tight text-gray-900 md:text-6xl">{title}</h1>
      <p className="mb-6 mt-4 max-w-2xl leading-relaxed text-slate-600">{intro}</p>
      <SelectionTools current={path} />
    </header>
  );
}
