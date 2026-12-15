import { SITE_CONFIG } from "@/lib/constants";
import { db } from "@/db";
import { products, categories } from "@/db/schema";
import { eq } from "drizzle-orm";
import { env } from "@/lib/env";
import { getCategorySeo } from "@/lib/seo-keywords";
import { getProductUrl } from "@/lib/products";

export const revalidate = 86400;

export async function GET() {
  const BASE = env.SITE_URL;

  const catRows = await db.select().from(categories).all();
  const productRows = await db
    .select({ slug: products.slug, category: products.category, model: products.model, name: products.name })
    .from(products)
    .where(eq(products.isActive, 1))
    .all();

  const categoryLinks = catRows
    .map((c) => {
      const seo = getCategorySeo(c.slug, c.name, c.description);
      return `- [${c.name}](${BASE}/${c.slug}): ${seo.llmsSummary}`;
    })
    .join("\n");

  const productLinks = productRows
    .map(
      (p) =>
        `- [${p.name.includes(p.model) ? p.name : p.model + " – " + p.name}](${BASE}${getProductUrl(p)})`
    )
    .join("\n");

  const content = `# TEAO — Automotive Damper & Latch Manufacturer

> ${SITE_CONFIG.fullName} supplies dampers and latches for automotive interiors, appliances and other mechanisms. Contact ${SITE_CONFIG.email} for model selection.

## Selection Resources
- [Damper selection guide](${BASE}/selection-guide)
- [Damper glossary](${BASE}/glossary)
- [Compare models](${BASE}/compare)

## Products by Category
${categoryLinks}

## All Products
${productLinks}

## Key Pages
- [Home](${BASE}/): Company overview and capabilities
- [Products](${BASE}/products): Full product catalog with technical specifications
- [Applications](${BASE}/applications): Industry use cases — automotive, sanitary, office, industrial
- [Quality](${BASE}/quality): Quality management, inspection and laboratory equipment
- [FAQ](${BASE}/faq): Common procurement and technical questions
- [Torque Converter](${BASE}/torque-converter): Free engineering torque unit conversion tool
- [Contact](${BASE}/contact): Send inquiry with drawing and specifications
- [About](${BASE}/about): Company history and manufacturing capabilities
- [News](${BASE}/news): Company updates and engineering insights

## Optional
- [Sitemap](${BASE}/sitemap.xml): XML sitemap with all URLs
- [Full Content](${BASE}/llms-full.txt): Product specifications and company information
`;

  return new Response(content, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
    },
  });
}
