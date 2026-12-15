import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";
import { getProductUrl } from "@/lib/products";

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await db.select({ category: products.category, slug: products.slug })
    .from(products)
    .where(and(eq(products.slug, slug), eq(products.isActive, 1)))
    .get();

  if (!product || !/^[a-z0-9-]+$/i.test(product.category)) {
    return new Response(null, { status: 404 });
  }

  const path = getProductUrl({ ...product, slug: encodeURIComponent(product.slug) });
  return new Response(null, { status: 301, headers: { Location: path + new URL(request.url).search } });
}
