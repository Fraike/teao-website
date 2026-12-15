import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";
import { ToolHeading } from "@/components/products/SelectionTools";
import { cycleLifeLabel, formatTorque, getProductUrl, mapDbProduct, operatingForceLabel, withUnit } from "@/lib/products";
import { Comparison } from "./Comparison";

export const metadata: Metadata = {
  title: "Compare TEAO Dampers and Latches",
  description: "Compare up to three TEAO models by torque, operating force, installation dimensions, gear geometry and damping direction.",
  alternates: { canonical: "/compare" },
};

export const dynamic = "force-dynamic";

export default async function ComparePage() {
  const rows = await db.select().from(products).where(eq(products.isActive, 1)).orderBy(products.model);
  const options = rows.map(row => {
    const p = mapDbProduct(row);
    const s = p.specifications;
    return {
      slug: p.slug, model: p.model, image: p.image, category: p.category, url: getProductUrl(p),
      specs: {
        "Damping torque": formatTorque(p),
        "Operating force": operatingForceLabel(p),
        "Press force": p.hard_force ? withUnit(p.hard_force, "N") : undefined,
        "Damping direction": p.buffer_direction,
        "Mounting": p.assembly_method,
        "Gear outside diameter": s["Teeth Outer Diameter"],
        "Listed diameter": s["尺寸"],
        "Inner diameter": s["内径"] === "-" ? undefined : s["内径"],
        "Housing diameter": s["Housing Diameter"],
        "Overall width": s["Overall Width"] || s["Total Width"],
        "Height": s["Total Height"],
        "Stroke": s.Stroke || s["行程"],
        "Teeth": s.Teeth,
        "Gear module": s.Module,
        "Pressure angle": s["Pressure Angle"],
        "Cycle life": cycleLifeLabel(p),
      },
    };
  });
  return (
    <div className="shell pb-24 pt-28">
      <ToolHeading path="/compare" title="Compare models" intro="Choose a product family and compare two or three models. Share the page URL to send your shortlist to a colleague." />
      <Comparison options={options} />
    </div>
  );
}
