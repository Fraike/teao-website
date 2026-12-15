export const damperSelection = {
  "glove-box-damper": {
    name: "Glove box dampers",
    application: "Automotive glove box",
    guide: "automotive-glove-box-dampers-guide",
    models: ["rd-v107", "rd-v109", "rd-v129"],
    selection: "Compare the damping medium, stroke, overall length and mounting dimensions for each model. Confirm lid weight, hinge position, opening angle and target opening time before selecting a damper.",
  },
  "gear-damper": {
    name: "Gear dampers (rotary dampers)",
    application: "Rotary motion control",
    guide: "rotary-damper-gear-damper-guide",
    models: ["rd-t001", "rd-t015", "rd-t029"],
    selection: "Compare torque range, damping direction, mounting and gear geometry. For a model recommendation, share your target torque, direction, available space and the mechanism drawing.",
  },
} as const;

export type DamperSelectionCategory = keyof typeof damperSelection;

export interface DamperGuide {
  category: DamperSelectionCategory;
  title: string;
  summary: string;
  selectionHeading: string;
}

export const damperGuides: Partial<Record<string, DamperGuide>> = {
  "automotive-glove-box-dampers-guide": {
    category: "glove-box-damper",
    title: "Glove Box Damper: How It Works and How to Choose One",
    summary: "A glove box damper slows the door as it opens. Compare air and oil models by stroke, mounting dimensions and opening time for your vehicle.",
    selectionHeading: "Selection Parameters",
  },
  "rotary-damper-gear-damper-guide": {
    category: "gear-damper",
    title: "Rotary Dampers: How to Select Torque, Gears and Mounting",
    summary: "Select a rotary damper for a lid, handle or cover. Compare TEAO gear dampers by torque range, gear module, mounting method and damping direction.",
    selectionHeading: "Recommended TEAO Rotary Damper Models",
  },
  "what-is-the-gear-damper": {
    category: "gear-damper",
    title: "What Is a Gear Damper? Parts, Direction and Applications",
    summary: "A gear damper slows motion through a mating gear or rack. Learn how to check tooth count, module and damping direction before choosing a model.",
    selectionHeading: "Key Performance Parameters",
  },
  "how-do-gear-dampers-work-teao-damper": {
    category: "gear-damper",
    title: "How Gear Dampers Control Lids, Handles and Covers",
    summary: "See how a mating gear drives a rotary damper and how torque, material and mounting choices affect the movement of lids, handles and covers.",
    selectionHeading: "Real-World Applications",
  },
  "what-is-a-rotary-damper-working-principle": {
    category: "gear-damper",
    title: "How a Rotary Damper Works: Mechanism and Torque",
    summary: "A rotary damper uses fluid resistance to slow rotation. See how the rotor, fluid viscosity, speed and temperature affect damping torque.",
    selectionHeading: "How a Rotary Damper Works",
  },
};

// The article template already renders the page title.
export function articleBody(content: string) {
  return content.replace(/^\s*<h1\b[^>]*>[\s\S]*?<\/h1>\s*/i, "")
    .replace(/<(\/?)h1(?=[\s>])/gi, "<$1h2");
}

export function getGuideBody(content: string, guide: DamperGuide) {
  const body = articleBody(content);
  const headings = [...body.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi)];
  const hasTakeaways = headings.some((heading) => heading[1].replace(/<[^>]+>/g, "").trim().toLowerCase() === "key takeaways");
  const selectionIndex = headings.findIndex((heading) => heading[1].replace(/<[^>]+>/g, "").trim() === guide.selectionHeading);
  const split = selectionIndex >= 0 ? headings[selectionIndex + 1]?.index : undefined;

  return {
    hasTakeaways,
    beforeSelection: split === undefined ? body : body.slice(0, split).trimEnd(),
    afterSelection: split === undefined ? "" : body.slice(split),
  };
}

export function getDamperInquiryUrl(category: string, application?: string, model?: string) {
  const query = new URLSearchParams({ product: category });
  if (application) query.set("application", application);
  if (model) query.set("model", model);
  return `/contact?${query}`;
}

export function withGuideCopy<T extends { slug: string; title: string; summary: string | null }>(article: T) {
  const guide = damperGuides[article.slug];
  return guide ? { ...article, title: guide.title, summary: guide.summary } : article;
}
