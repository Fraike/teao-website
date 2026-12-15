"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { catalogUrl } from "@/lib/catalog-page";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function Pagination({
  path,
  page,
  totalPages,
  onPageChange,
}: {
  path?: string;
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;

  const pages: (number | "...")[] = [];
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || (i >= page - 1 && i <= page + 1)) {
      pages.push(i);
    } else if (pages[pages.length - 1] !== "...") {
      pages.push("...");
    }
  }

  function control(target: number, label: string, content: ReactNode) {
    const active = target === page;
    const props = {
      "aria-label": label,
      "aria-current": active ? "page" as const : undefined,
      className: `w-9 h-9 flex items-center justify-center rounded-lg text-sm font-bold transition-colors disabled:opacity-30 disabled:cursor-not-allowed ${
        active
          ? "bg-[#ED7606] text-white"
          : "border border-[#E5E7EB] text-[#666666] hover:border-[#ED7606] hover:text-[#ED7606]"
      }`,
    };
    const disabled = target < 1 || target > totalPages || active;
    if (path && !disabled) {
      return <Link key={label} href={catalogUrl(path, target)} {...props}>{content}</Link>;
    }
    return (
      <button key={label} type="button" {...props} disabled={disabled} onClick={() => onPageChange(target)}>
        {content}
      </button>
    );
  }

  return (
    <nav aria-label="Product pages" className="flex items-center justify-center gap-1 mt-8">
      {control(page - 1, "Previous page", <ChevronLeft size={16} />)}
      {pages.map((p, i) =>
        p === "..." ? (
          <span key={`dots-${i}`} className="w-9 h-9 flex items-center justify-center text-[#9CA3AF] text-sm">
            ...
          </span>
        ) : control(p, `Page ${p}`, p)
      )}
      {control(page + 1, "Next page", <ChevronRight size={16} />)}
    </nav>
  );
}
