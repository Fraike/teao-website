"use client";

import { useState, useMemo } from "react";
import type { Product, CategoryInfo } from "@/types";
import { PAGE_SIZE, pageItems } from "@/lib/catalog-page";
import { ProductSearch } from "./ProductSearch";
import { ProductTable } from "./ProductTable";
import { ProductCardMobile } from "./ProductCardMobile";
import { Pagination } from "./Pagination";
import { ProductFilterSidebar, type FilterState } from "./ProductFilterSidebar";

export function ProductListClient({
  initialPage,
  products,
  category,
}: {
  initialPage: number;
  products: Product[];
  category?: CategoryInfo;
}) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(initialPage);
  const showFilter = category?.slug === "gear-damper";

  const filterOptions = useMemo(() => {
    if (!showFilter) return null;

    const torques = products.flatMap(({ torque }) =>
      torque?.unit === "gf.cm" ? [torque.min, torque.max] : [],
    );
    return {
      torqueRange: {
        min: torques.length ? Math.floor(Math.min(...torques)) : 0,
        max: torques.length ? Math.ceil(Math.max(...torques)) : 1000,
      },
      mountingOptions: [...new Set(products.map((p) => p.assembly_method).filter(Boolean))] as string[],
      dampingOptions: [...new Set(products.map((p) => p.buffer_direction).filter(Boolean))] as string[],
    };
  }, [products, showFilter]);

  // Filter state
  const [filters, setFilters] = useState<FilterState>({
    torqueMin: null,
    torqueMax: null,
    mountingMethods: [],
    dampingDirections: [],
  });

  const filtered = useMemo(() => {
    let result = products;

    // Apply search
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (p) => p.model.toLowerCase().includes(q) || p.name.toLowerCase().includes(q),
      );
    }

    // Apply torque filter
    if (filters.torqueMin !== null || filters.torqueMax !== null) {
      result = result.filter((p) => {
        if (!p.torque) return false;
        const val = p.torque.unit === "gf.cm"
          ? (p.torque.min + p.torque.max) / 2
          : p.torque.unit === "kgf.cm"
            ? (p.torque.min + p.torque.max) / 2 * 1000
            : (p.torque.min + p.torque.max) / 2 * 10197.16;
        if (filters.torqueMin !== null && val < filters.torqueMin) return false;
        if (filters.torqueMax !== null && val > filters.torqueMax) return false;
        return true;
      });
    }

    // Apply mounting method filter
    if (filters.mountingMethods.length > 0) {
      result = result.filter((p) =>
        p.assembly_method && filters.mountingMethods.includes(p.assembly_method),
      );
    }

    // Apply damping direction filter
    if (filters.dampingDirections.length > 0) {
      result = result.filter((p) =>
        p.buffer_direction && filters.dampingDirections.includes(p.buffer_direction),
      );
    }

    return result;
  }, [products, search, filters]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(filtered === products ? initialPage : page, totalPages);

  const paged = pageItems(filtered, safePage);
  const catalogPath = category ? `/${category.slug}` : "/products";

  const handleSearch = (v: string) => {
    setSearch(v);
    setPage(1);
  };

  const handlePageChange = (p: number) => {
    setPage(p);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className={filterOptions ? "shell product-list-with-filters" : "shell"}>
      {filterOptions && (
        <aside
          aria-label="Product filters"
          className="xl:sticky xl:top-20 xl:col-start-1 xl:row-start-2 xl:max-h-[calc(100dvh-6rem)] xl:self-start xl:overflow-y-auto"
        >
          <ProductFilterSidebar filters={filters} onChange={(next) => { setFilters(next); setPage(1); }} {...filterOptions} />
        </aside>
      )}

      <div className={`flex items-center justify-between gap-4 ${filterOptions ? "mb-1 xl:col-start-2 xl:row-start-1" : "mb-6"}`}>
        <div className="flex items-center gap-3">
          <span className="text-xs font-black uppercase tracking-[0.16em] text-[#9CA3AF]">Products</span>
          <span className="inline-flex items-center justify-center min-w-[28px] h-7 rounded-full bg-[#111827] text-white text-xs font-extrabold px-2">
            {filtered.length}
          </span>
        </div>
        <ProductSearch value={search} onChange={handleSearch} />
      </div>

      <div className="min-w-0 xl:col-start-2 xl:row-start-2">
        <ProductTable products={paged} />

        <div className="lg:hidden grid grid-cols-1 sm:grid-cols-2 gap-3">
          {paged.map((product) => (
            <ProductCardMobile key={product.slug} product={product} />
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="text-center py-16">
            <p className="text-[#9CA3AF] text-sm">No products match your filters.</p>
          </div>
        )}

        <Pagination path={filtered === products ? catalogPath : undefined} page={safePage} totalPages={totalPages} onPageChange={handlePageChange} />
      </div>
    </div>
  );
}
