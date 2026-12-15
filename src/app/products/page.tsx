import { Suspense } from "react";
import ProductsLoading from "@/components/products/ProductsLoading";
import { getAlternateUrls } from "@/lib/i18n";
import { catalogPage, catalogUrl, pageItems, type CatalogQuery } from "@/lib/catalog-page";
import type { Metadata } from "next";
import { db } from "@/db";
import { products } from "@/db/schema";
import { mapDbProduct, getProductUrl } from "@/lib/products";
import { notFound } from "next/navigation";
import { JsonLdScript, collectionPageSchema } from "@/lib/structured-data";
import { CategoryHero } from "@/components/products/CategoryHero";
import { SelectionTools } from "@/components/products/SelectionTools";
import { CategoryTabs } from "@/components/products/CategoryTabs";
import { ProductListClient } from "@/components/products/ProductListClient";
import { InquiryCTA } from "@/components/products/InquiryCTA";
import { AUTOMOTIVE_SEO_KEYWORDS, GLOBAL_SEO_KEYWORDS } from "@/lib/seo-keywords";

const metadata = {
  title: "Products | Gear, Rotary, Axial, Barrel & Glove Box Dampers",
  description:
    "Browse TEAO precision dampers and motion control components: gear dampers, rotary dampers, axial dampers, barrel dampers, glove box dampers, latches and custom solutions.",
  keywords: [
    "gear damper",
    "rotary damper",
    "axial damper",
    "barrel damper",
    "glove box damper",
    "automotive interior damper",
    "motion control damper",
    ...GLOBAL_SEO_KEYWORDS,
    ...AUTOMOTIVE_SEO_KEYWORDS,
  ],
};

type Props = { searchParams: Promise<CatalogQuery> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const page = catalogPage(await searchParams);
  if (!page) notFound();
  return {
    ...metadata,
    title: page === 1 ? metadata.title : `${metadata.title} – Page ${page}`,
    alternates: {
      canonical: catalogUrl("/products", page),
      languages: page === 1 ? getAlternateUrls("/products") : undefined,
    },
  };
}

export default async function ProductsPage({ searchParams }: Props) {
  const page = catalogPage(await searchParams);
  if (!page) notFound();
  // Do not stream a loading shell before later pages can return an HTTP 404.
  if (page > 1) return <Catalog page={page} />;
  return <Suspense fallback={<ProductsLoading />}><Catalog page={page} /></Suspense>;
}

async function Catalog({ page }: { page: number }) {
  const productRows = await db.select().from(products).all();

  const mappedProducts = productRows
    .map(mapDbProduct)
    .filter((p) => p.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const visible = pageItems(mappedProducts, page);
  if (page > 1 && !visible.length) notFound();
  const productItems = visible.map((p) => ({
    name: `${p.model} – ${p.name}`,
    url: getProductUrl(p),
  }));
  const listingJsonLd = collectionPageSchema(
    "All Products",
    "Full range of precision gear dampers, rotary dampers, axial dampers, barrel dampers, glove box dampers, latches and custom motion control components.",
    productItems,
    {
      url: catalogUrl("/products", page),
      keywords: [...GLOBAL_SEO_KEYWORDS, ...AUTOMOTIVE_SEO_KEYWORDS],
      about: ["gear damper", "rotary damper", "axial damper", "barrel damper", "glove box damper", "automotive interior damper"],
    },
  );

  return (
    <>
      <JsonLdScript data={listingJsonLd} />
      <div>
        <CategoryHero />
        <CategoryTabs />
        <section className="section !pt-4 !pb-12">
          <ProductListClient key={page} initialPage={page} products={mappedProducts} />
          <div className="shell mt-8">
            <SelectionTools />
          </div>
        </section>
      </div>
      <InquiryCTA />
    </>
  );
}
