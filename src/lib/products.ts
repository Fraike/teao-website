import type { Product, ProductCategory } from "@/types";
import type { products } from "@/db/schema";

type DbProduct = typeof products.$inferSelect;

/** Parse JSON fields from a DB row, keeping DB column names (for API responses) */
export function serializeProduct(row: DbProduct): Record<string, unknown> {
  return {
    ...row,
    features: JSON.parse(row.features || "[]"),
    images: JSON.parse(row.images || "[]"),
    techParams: row.techParams ? JSON.parse(row.techParams) : undefined,
    specifications: JSON.parse(row.specifications || "{}"),
    torque: row.torque ? JSON.parse(row.torque) : undefined,
    durability: row.durability ? JSON.parse(row.durability) : undefined,
    materials: JSON.parse(row.materials || "[]"),
    characteristics: JSON.parse(row.characteristics || "[]"),
    performanceCharts: row.performanceCharts ? JSON.parse(row.performanceCharts) : undefined,
    applications: JSON.parse(row.applications || "[]"),
    applicationScenarios: row.applicationScenarios ? JSON.parse(row.applicationScenarios) : undefined,
    variants: row.variants ? JSON.parse(row.variants) : undefined,
    tags: JSON.parse(row.tags || "[]"),
    isActive: Boolean(row.isActive),
  };
}

/** Stringify JSON fields for DB insert/update from a form payload */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function deserializeProduct(data: Record<string, any>) {
  return {
    ...data,
    features: JSON.stringify(data.features || []),
    images: JSON.stringify(data.images || []),
    techParams: data.techParams ? JSON.stringify(data.techParams) : null,
    specifications: JSON.stringify(data.specifications || {}),
    torque: data.torque ? JSON.stringify(data.torque) : null,
    durability: data.durability ? JSON.stringify(data.durability) : null,
    materials: JSON.stringify(data.materials || []),
    characteristics: JSON.stringify(data.characteristics || []),
    performanceCharts: data.performanceCharts ? JSON.stringify(data.performanceCharts) : null,
    applications: JSON.stringify(data.applications || []),
    applicationScenarios: data.applicationScenarios ? JSON.stringify(data.applicationScenarios) : null,
    tags: JSON.stringify(data.tags || []),
    isActive: data.isActive ? 1 : 0,
  };
}

/** Old imports sometimes include the unit in the value itself. */
export function withUnit(value: string, unit: string): string {
  const text = value.trim().replace(/(\d)N$/, "$1 N");
  return /[0-9]$/.test(text) ? `${text} ${unit}` : text;
}

export function cardDimension(product: Product) {
  const specs = product.specifications;
  if (specs["Overall Width"]) return { label: "Width", value: specs["Overall Width"] };
  if (product.category === "gear-damper" && specs["Teeth Outer Diameter"]) {
    return { label: "Gear OD", value: specs["Teeth Outer Diameter"] };
  }
  return { label: "Dia", value: findSpecValue(product, "尺寸") };
}

export function operatingForceLabel(product: Product) {
  const value = product.force_range || product.specifications["操作力"] || product.specifications.Force;
  return value ? withUnit(value.replace(/~/g, "–"), "N") : undefined;
}

export function mapDbProduct(row: DbProduct): Product {
  const range: Product["torque"] = row.torque ? JSON.parse(row.torque) : undefined;
  // Legacy imports put operating force (N) into the torque field.
  const force = range?.unit === "N" ? formatTorque({ torque: range }) : null;
  return {
    slug: row.slug,
    model: row.model,
    name: row.name,
    category: row.category as ProductCategory,
    sub_type: (row.subType as "individual" | "series" | undefined) ?? undefined,
    series: row.series ?? undefined,
    variant: row.variant ?? undefined,
    summary: row.summary,
    description: row.description,
    features: JSON.parse(row.features || "[]"),
    image: row.image,
    images: JSON.parse(row.images || "[]"),
    tech_params: row.techParams ? JSON.parse(row.techParams) : undefined,
    specifications: JSON.parse(row.specifications || "{}"),
    torque: force ? undefined : range,
    force_range: row.forceRange || force || undefined,
    hard_torque: row.hardTorque ?? undefined,
    hard_force: row.hardForce || undefined,
    sound_type: (row.soundType as "audible" | "silent" | undefined) ?? (row.category === "latch" ? "audible" : undefined),
    durability: row.durability ? JSON.parse(row.durability) : undefined,
    materials: JSON.parse(row.materials || "[]"),
    characteristics: JSON.parse(row.characteristics || "[]"),
    dimension_drawing: row.dimensionDrawing ?? undefined,
    performance_charts: row.performanceCharts ? JSON.parse(row.performanceCharts) : undefined,
    buffer_direction: row.bufferDirection ?? undefined,
    assembly_method: row.assemblyMethod ?? undefined,
    applications: JSON.parse(row.applications || "[]"),
    application_scenarios: row.applicationScenarios ? JSON.parse(row.applicationScenarios) : undefined,
    seo_title: row.seoTitle ?? undefined,
    seo_description: row.seoDescription ?? undefined,
    tags: JSON.parse(row.tags || "[]"),
    status: (row.status as "active" | "inactive" | "draft" | undefined) ?? "active",
    isActive: Boolean(row.isActive),
    sortOrder: row.sortOrder,
    variants: row.variants ? JSON.parse(row.variants) : undefined,
  };
}

export interface ProductFilters {
  search: string;
  torqueRange: string;
  application: string;
  attachment: string;
}

export type SortOption = "default" | "torque-asc" | "torque-desc";

export interface TorqueRange {
  scaleMax: number;
  start: number;
  width: number;
}

/** Round value up to a "nice" ceiling (1, 2, 5, 10, 20, 50, 100, etc.) */
export function niceCeil(value: number) {
  if (value <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(value));
  const normalized = value / power;
  const step = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
  return step * power;
}

/** Compute torque range bar display values (scale max, start%, width%) */
export function getTorqueRange(product: Product): TorqueRange | null {
  const torque = product.torque;
  if (!torque) return null;
  const scaleMax = niceCeil(torque.max * 1.45);
  const rawStart = Math.max(0, Math.min(100, (torque.min / scaleMax) * 100));
  const rawEnd = Math.max(rawStart, Math.min(100, (torque.max / scaleMax) * 100));
  const minWidth = 6; // minimum bar width in %
  const width = Math.min(Math.max(minWidth, rawEnd - rawStart), 100 - rawStart);
  const start = rawStart + rawEnd > 0 ? Math.min(rawStart, 100 - width) : rawStart;
  return { scaleMax, start, width };
}

/** Format torque range as human-readable string */
export function formatTorque(product: Pick<Product, "torque">) {
  if (!product.torque) return null;
  const { min, max, unit } = product.torque;
  return min === max ? `${min} ${unit}` : `${min} – ${max} ${unit}`;
}

/** Clean up assembly method string */
export function formatMount(value?: string) {
  if (!value) return null;
  return value.replace(/Screw Fixing/gi, "Screw fit");
}

/** Look up a spec value from both specifications and tech_params, case-insensitive partial match */
export function findSpecValue(product: Product, key: string): string | number | null {
  const lowerKey = key.toLowerCase();
  const specs = product.specifications;

  // Exact match first
  for (const [k, v] of Object.entries(specs)) {
    if (k.toLowerCase() === lowerKey) return v;
  }
  // Partial match for composite keys
  for (const [k, v] of Object.entries(specs)) {
    if (k.toLowerCase().includes(lowerKey)) return v;
  }
  // tech_params fallback
  if (product.tech_params) {
    for (const [k, v] of Object.entries(product.tech_params)) {
      if (k.toLowerCase().includes(lowerKey)) return v;
    }
  }
  return null;
}

export function filterProducts(products: Product[], filters: ProductFilters): Product[] {
  return products.filter((p) => {
    if (filters.search) {
      const q = filters.search.toLowerCase();
      const matchesModel = p.model.toLowerCase().includes(q);
      const matchesName = p.name.toLowerCase().includes(q);
      if (!matchesModel && !matchesName) return false;
    }

    if (filters.torqueRange && p.torque) {
      const [lo, hi] = filters.torqueRange.split("-").map(Number);
      if (hi) {
        if (p.torque.max < lo || p.torque.min > hi) return false;
      } else {
        if (p.torque.max < lo) return false;
      }
    }

    if (filters.application) {
      const app = filters.application.toLowerCase();
      if (!p.applications.some((a) => a.toLowerCase().includes(app))) return false;
    }

    if (filters.attachment) {
      if (!p.assembly_method || p.assembly_method !== filters.attachment) return false;
    }

    return true;
  });
}

export function sortProducts(products: Product[], sortBy: SortOption): Product[] {
  const sorted = [...products];

  switch (sortBy) {
    case "torque-asc":
      return sorted.sort((a, b) => (a.torque?.min ?? 0) - (b.torque?.min ?? 0));
    case "torque-desc":
      return sorted.sort((a, b) => (b.torque?.max ?? 0) - (a.torque?.max ?? 0));
    default:
      return sorted.sort((a, b) => a.sortOrder - b.sortOrder);
  }
}

export function getAllApplications(products: Product[]): string[] {
  const apps = new Set<string>();
  for (const p of products) {
    for (const a of p.applications) {
      apps.add(a);
    }
  }
  return Array.from(apps).sort();
}

export function getAllAttachments(products: Product[]): string[] {
  const attachments = new Set<string>();
  for (const p of products) {
    if (p.assembly_method) attachments.add(p.assembly_method);
  }
  return Array.from(attachments).sort();
}

export function getProductUrl(product: { slug: string; category: string }): string {
  return `/${product.category}/${product.slug}`;
}

export function getCategoryUrl(category: { slug: string } | string): string {
  const slug = typeof category === "string" ? category : category.slug;
  return `/${slug}`;
}

/** English catalog copy uses live specifications when the editor left the body empty. */
export function productOverview(p: Product) {
  const specs = p.specifications;
  const torque = formatTorque(p)?.replace("Kgf.cm", "kgf.cm").replace(" – ", "–");
  const force = operatingForceLabel(p);
  const facts: string[] = [];
  let type: string;
  let selection: string;

  if (p.category === "gear-damper") {
    type = "a gear damper (rotary damper)";
    const diameter = specs["Teeth Outer Diameter"];
    if (specs.Teeth && specs.Module) {
      const geometry = diameter ? `${specs.Teeth} teeth, a module of ${specs.Module} and an outside diameter of ${diameter}` : `${specs.Teeth} teeth and a module of ${specs.Module}`;
      facts.push(`The gear has ${geometry}.`);
    } else if (diameter) {
      facts.push(`The gear outside diameter is ${diameter}.`);
    }
    selection = "Match the module and pressure angle to the mating gear or rack. Check the center distance and clearance against your drawing.";
  } else if (p.category === "axial-damper") {
    type = "an axial damper (barrel damper)";
    const bore = specs["内径"];
    if (bore && bore !== "-") facts.push(`The inner diameter is ${withUnit(bore.replace(/^φ/, ""), "mm")}.`);
    if (specs["Outer Diameter"]) facts.push(`The outside diameter is ${specs["Outer Diameter"]}.`);
    selection = "Check the shaft fit and available space at the hinge. Specify the rotation angle and which direction needs damping.";
  } else if (p.category === "glove-box-damper") {
    type = "a glove box damper";
    const stroke = specs.Stroke || specs["行程"];
    const medium = specs["原理类型"];
    if (medium === "Air" || medium === "Oil") type = `an ${medium.toLowerCase()}-damped glove box damper`;
    if (stroke) facts.push(`The stroke is ${stroke}.`);
    if (specs["Total Length"]) facts.push(`The overall length is ${specs["Total Length"]}.`);
    selection = "Measure the travel between the mounting points from closed to fully open. Check the opening time with the glove box both empty and loaded.";
  } else if (p.category === "latch" || /\blatch\b/i.test(p.name)) {
    type = "a latch";
    if (specs["Total Height"]) facts.push(`The overall height is ${specs["Total Height"]}.`);
    selection = "Check the striker alignment and available travel. Confirm the force needed to engage and release the latch in your assembly.";
  } else {
    type = /\bsynchronizer\b/i.test(p.name) ? "a synchronizer" : "a motion control component";
    selection = "Share the mounting dimensions, load and travel of your mechanism so TEAO can check the fit against your drawing.";
  }

  const rating = torque ? ` with a torque of ${torque}` : force ? ` with an operating force of ${force}` : "";
  const intro = `${p.model} is ${type}${rating}.`;
  if (p.buffer_direction === "Bidirectional") facts.push("It provides damping in both directions.");
  if (p.assembly_method === "Screw Fixing") facts.push("It mounts with screws.");
  if (p.assembly_method === "Snap fit") facts.push("It uses a snap-fit mount.");

  const description = p.description?.trim() || [intro, ...facts].join(" ");
  const customSeo = p.seo_description?.trim();
  const legacy = / is (?:a rotary damper \/ gear damper for quiet|an axial damper \/ barrel damper for compact|a glove box damper for controlled descent|a latch mechanism for controlled locking|a TEAO motion control component for custom)/.test(customSeo || "");
  const meta = customSeo && !legacy && !/^(Torque|Operating Force):/i.test(customSeo)
    ? customSeo : facts.reduce((text, sentence) =>
      text.length + sentence.length < 160 ? `${text} ${sentence}` : text, intro);
  return { description, meta, selection };
}

export function relatedModels(current: Product, products: Product[]) {
  function score(p: Product) {
    const shared = ["Module", "Teeth", "原理类型", "行程", "内径"].filter(key =>
      current.specifications[key] && current.specifications[key] !== "-" &&
      current.specifications[key] === p.specifications[key]);
    let points = shared.length * 2;
    if (p.assembly_method && p.assembly_method === current.assembly_method) points++;
    if (p.torque && current.torque && p.torque.unit.toLowerCase() === current.torque.unit.toLowerCase()
        && p.torque.min <= current.torque.max && p.torque.max >= current.torque.min) points += 2;
    if (p.force_range && current.force_range) points += operatingForceLabel(p) === operatingForceLabel(current) ? 3 : 1;
    return points;
  }
  return products.filter(p => p.isActive && p.category === current.category && p.slug !== current.slug)
    .sort((a, b) => score(b) - score(a) || a.sortOrder - b.sortOrder);
}

const SPEC_LABELS: Record<string, string> = {
  "尺寸": "Dia",
  "内径": "Inner Dia",
  "角度限制": "Angle",
  "行程": "Stroke",
  "原理类型": "Type",
  "操作力": "Operating Force",
  "Outer Diameter": "Outer Diameter",
  "Inner Dia": "Inner Dia",
  "Total Height": "Total Height",
  "Total Length": "Total Length",
  "Total Width": "Total Width",
  "Clip Width": "Clip Width",
  "Teeth Outer Diameter": "Gear Outside Diameter",
  "Teeth Height": "Teeth Height",
  "Positioning Hole": "Positioning Hole",
  "Hard Torque": "Hard Torque",
  "Direction": "Direction",
  "Force": "Operating Force",
  "Stroke": "Stroke",
  "Material": "Material",
};

export function specificationRows(specifications: Record<string, string>) {
  const gearDiameter = specifications["Teeth Outer Diameter"];
  const rows = Object.entries(specifications).filter(([key, value]) =>
    key !== "Teeth Outer Diameter" && !(key === "Outer Diameter" && gearDiameter && value === gearDiameter)
  );
  if (gearDiameter) rows.unshift(["Teeth Outer Diameter", gearDiameter]);

  return rows.map(([key, value]) => ({
    key,
    label: SPEC_LABELS[key] ?? key,
    value: key === "Force" || key === "操作力" ? String(value).replace(/~/g, "–") : value,
  }));
}

/** Match the minimum cycle rating shown in the product performance panel. */
export function cycleLifeLabel(product: Pick<Product, "durability">) {
  const rating = product.durability;
  if (!rating?.cycles) return undefined;
  return `≥ ${rating.cycles.toLocaleString("en-US")} ${rating.cycles_unit || "cycles"}`;
}
