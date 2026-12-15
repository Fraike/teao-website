import { withGuideCopy } from "@/lib/growth-content";
import { selectionText } from "@/content/selection-questions";
import { db } from "@/db";
import { products, categories, news } from "@/db/schema";
import { eq } from "drizzle-orm";
import { cycleLifeLabel, getProductUrl, mapDbProduct, productOverview, specificationRows, formatTorque } from "@/lib/products";
import { SITE_CONFIG } from "@/lib/constants";
import { env } from "@/lib/env";
import { getCategorySeo } from "@/lib/seo-keywords";

export const revalidate = 86400;

export async function GET() {
  const BASE = env.SITE_URL;

  const catRows = await db.select().from(categories).all();
  const productRows = await db.select().from(products).where(eq(products.isActive, 1)).all();
  const newsRows = (await db
    .select()
    .from(news)
    .all())
    .filter((n) => Boolean(n.isPublished)).map(withGuideCopy);

  const parts: string[] = [];

  // Company section
  parts.push(`# ${SITE_CONFIG.fullName} (${SITE_CONFIG.name})

## Selection Resources
- [Damper selection guide](${BASE}/selection-guide)
- [Damper glossary](${BASE}/glossary)
- [Compare models](${BASE}/compare)

## Company Overview
- **Legal Name:** ${SITE_CONFIG.fullName}
- **Brand:** ${SITE_CONFIG.name}
- **Founded:** ${SITE_CONFIG.founded}
- **Location:** ${SITE_CONFIG.address}
- **Email:** ${SITE_CONFIG.email}
- **URL:** ${BASE}

- **Manufacturing:** [Company profile](${BASE}/about/teao-damper-manufacturer)
- **Inspection and validation:** [Quality and testing](${BASE}/quality)
- **Automotive applications:** [Interior mechanisms](${BASE}/applications/automotive)

## Engineering questions
${selectionText(BASE)}

## Quotation and samples
Share the model, drawing, target motion, operating conditions and expected volume. Confirm sample availability, price, minimum order and lead time with TEAO for your project.
[Request a quotation](${BASE}/contact) · [Procurement FAQ](${BASE}/faq)
`);

  // Categories
  parts.push(`## Product Categories
`);
  for (const cat of catRows) {
    const seo = getCategorySeo(cat.slug, cat.name, cat.description);
    parts.push(`### ${cat.name} (${cat.slug})
${seo.llmsSummary}

[Browse ${cat.name}](${BASE}/${cat.slug})
`);
  }

  // Individual products with full specs
  parts.push(`## Products
`);
  for (const row of productRows) {
    const p = mapDbProduct(row);
    parts.push(`### ${p.name.includes(p.model) ? p.name : p.model + " – " + p.name}
- **Category:** ${p.category}
- **Summary:** ${p.summary}
- **Description:** ${productOverview(p).description}
${specificationRows(p.specifications).filter(({value}) => value && value !== "-").map(({label, value}) => `- **${label}:** ${value}`).join("\n")}
${p.torque ? `- **Torque:** ${formatTorque(p)}` : ""}
${p.durability?.temperature ? `- **Operating Temperature:** ${p.durability.temperature}` : ""}
${p.durability?.cycles ? `- **Cycle Life:** ${cycleLifeLabel(p)}` : ""}
${p.buffer_direction ? `- **Damping Direction:** ${p.buffer_direction}` : ""}
${p.assembly_method ? `- **Assembly Method:** ${p.assembly_method}` : ""}
${p.characteristics?.length ? `- **Characteristics:** ${p.characteristics.join(", ")}` : ""}
${p.materials?.length ? `- **Materials:** ${p.materials.map((m) => `${m.part}: ${m.material}`).join("; ")}` : ""}
${p.applications?.length ? `- **Applications:** ${p.applications.join(", ")}` : ""}
- **URL:** ${BASE}${getProductUrl(p)}
`);
  }

  if (newsRows.length > 0) {
    parts.push(`## News & Updates
`);
    for (const article of newsRows) {
      parts.push(`### ${article.title}
- **Category:** ${article.category}
- **Date:** ${article.publishedAt}
- **Summary:** ${article.summary}
- **URL:** ${BASE}/news/${article.slug}.html
`);
    }
  }

  return new Response(parts.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
    },
  });
}
