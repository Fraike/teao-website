import { getAlternateUrls } from "@/lib/i18n";
import { catalogPage, catalogUrl, pageItems, type CatalogQuery } from "@/lib/catalog-page";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { categories, products } from "@/db/schema";
import { mapDbProduct, getProductUrl } from "@/lib/products";
import { JsonLdScript, collectionPageSchema, breadcrumbSchema, faqPageSchema } from "@/lib/structured-data";
import type { CategoryInfo } from "@/types";
import { CategoryHero } from "@/components/products/CategoryHero";
import { SelectionTools } from "@/components/products/SelectionTools";
import { CategoryTabs } from "@/components/products/CategoryTabs";
import { ProductListClient } from "@/components/products/ProductListClient";
import { ApplicationContent } from "@/components/products/ApplicationContent";
import { CategoryExplainer } from "@/components/products/CategoryExplainer";
import { InquiryCTA } from "@/components/products/InquiryCTA";
import { getCategorySeo } from "@/lib/seo-keywords";
import Link from "next/link";
import { damperSelection, getDamperInquiryUrl, type DamperSelectionCategory } from "@/lib/growth-content";

const VALID_CATEGORIES = ["gear-damper", "axial-damper", "glove-box-damper", "latch", "other"];

interface Props {
  searchParams: Promise<CatalogQuery>;
  params: Promise<{ category: string }>;
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { category } = await params;
  const page = catalogPage(await searchParams);
  if (!page) notFound();
  if (!VALID_CATEGORIES.includes(category)) return { title: "Category Not Found" };

  const catRow = await db.select().from(categories).where(eq(categories.slug, category)).get();
  if (!catRow) return { title: "Category Not Found" };

  const seo = getCategorySeo(category, catRow.name, catRow.description);
  const title = seo.title.replace(/\s*\|\s*TEAO$/i, "");

  return {
    title: page === 1 ? title : `${title} – Page ${page}`,
    description: seo.description,
    keywords: [...seo.keywords, ...seo.aliases, "TEAO"],
    alternates: {
      canonical: catalogUrl(`/${category}`, page),
      languages: page === 1 ? getAlternateUrls(`/${category}`) : undefined,
    },
    openGraph: {
      title: seo.title,
      description: seo.description,
      images: [{ url: catRow.image, width: 1200, height: 800 }],
    },
    twitter: {
      card: "summary_large_image",
      title: seo.title,
      description: seo.description,
      images: [catRow.image],
    },
  };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { category } = await params;
  const page = catalogPage(await searchParams);
  if (!page) notFound();

  if (!VALID_CATEGORIES.includes(category)) notFound();

  const catRow = await db.select().from(categories).where(eq(categories.slug, category)).get();
  if (!catRow) notFound();

  const categoryInfo: CategoryInfo = {
    slug: catRow.slug as CategoryInfo["slug"],
    name: catRow.name,
    description: catRow.description,
    image: catRow.image,
  };
  const seo = getCategorySeo(category, catRow.name, catRow.description);

  const productRows = await db
    .select()
    .from(products)
    .where(eq(products.category, category))
    .all();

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
    seo.title.replace(" | TEAO", ""),
    seo.description,
    productItems,
    {
      url: catalogUrl(`/${category}`, page),
      keywords: [...seo.keywords, ...seo.aliases],
      about: [...seo.keywords.slice(0, 8), ...seo.aliases],
    },
  );

  const breadcrumbJsonLd = breadcrumbSchema([
    { name: "Home", url: "/" },
    { name: categoryInfo.name },
  ]);

  const categoryFAQ = seo.faq;
  const selection = damperSelection[category as DamperSelectionCategory];

  return (
    <>
      <JsonLdScript data={listingJsonLd} />
      <JsonLdScript data={breadcrumbJsonLd} />
      <JsonLdScript data={faqPageSchema(categoryFAQ)} />
      <div className={category === "gear-damper" ? "gear-catalog" : undefined}>
        <CategoryHero category={categoryInfo} />
        <CategoryTabs current={category} />
        <section className="section !pt-4 !pb-12">
          <ProductListClient key={catalogUrl(`/${category}`, page)} initialPage={page} products={mappedProducts} category={categoryInfo} />
          <div className="shell mt-8">
            <SelectionTools category={categoryInfo?.slug} />
          </div>
          {selection && (
            <div className="shell">
              <aside aria-labelledby="selection-guide" className="mt-5 rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-5 sm:p-6">
                <h2 id="selection-guide" className="text-xl font-extrabold text-[#111827]">How to select a damper</h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#4B5563]">{selection.selection}</p>
                <div className="mt-4 flex flex-wrap items-center gap-4">
                  <Link href={getDamperInquiryUrl(category, selection.application)} className="btn btn-primary" data-analytics-event="cta_click" data-analytics-target-type="category" data-analytics-target-id={category} data-analytics-source="category_selection">
                    Request selection support
                  </Link>
                  <Link href={`/news/${selection.guide}.html`} className="text-sm font-bold text-[#9A4D06] hover:underline">Read the selection guide</Link>
                </div>
              </aside>
            </div>
          )}
        </section>
      </div>
      <CategoryExplainer category={categoryInfo} />
      <ApplicationContent category={categoryInfo} />
      {categoryFAQ.length > 0 && (
        <section className="shell pb-10" aria-labelledby="category-questions">
          <h2 id="category-questions" className="mb-4 text-xl font-bold">Frequently asked questions</h2>
          {categoryFAQ.map(({ q, a }) => (
            <details key={q} className="border-t border-gray-200 py-4">
              <summary className="cursor-pointer font-semibold">{q}</summary>
              <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-600">{a}</p>
            </details>
          ))}
        </section>
      )}
      <InquiryCTA />
    </>
  );
}
