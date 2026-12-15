import { and, eq, inArray, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";
import { withLocale, type Locale } from "@/lib/i18n";
import { getProductUrl } from "@/lib/products";
import type { Product } from "@/types";

export async function torqueCatalog(locale?: Locale) {
  const rows = await db.select({
    slug: products.slug, category: products.category, model: products.model,
    name: products.name, summary: products.summary, torque: products.torque,
  }).from(products).where(and(
    eq(products.isActive, 1),
    inArray(products.category, ["gear-damper", "glove-box-damper"]),
    isNotNull(products.torque),
  )).orderBy(products.sortOrder, products.model);

  return rows.flatMap(row => {
    const torque: Product["torque"] = JSON.parse(row.torque || "null");
    if (!torque || !["gf.cm", "kgf.cm", "N·m"].includes(torque.unit)) return [];
    const path = getProductUrl(row);
    return [{
      model: row.model, name: row.name, summary: row.summary, torque,
      url: locale ? withLocale(path, locale) : path,
    }];
  });
}
