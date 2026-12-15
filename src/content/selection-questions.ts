export const selectionQuestions = [
  {
    q: "When should I choose a gear damper instead of an axial damper?",
    a: "Start with the drive mechanism. In the TEAO catalog, a gear damper (rotary damper) engages a rack or mating gear. Check tooth count, module and pressure angle. For a damper mounted at a hinge, compare axial dampers (barrel dampers) by torque, shaft fit and available space.",
    href: "/compare",
    label: "Compare model specifications",
  },
  {
    q: "How do I select a glove box damper?",
    a: "Measure how far the attachment points move between the closed and open positions. Compare this travel with the listed stroke and check the installed length and mounting holes. Test the opening time with the glove box empty and loaded at the temperatures your assembly will encounter.",
    href: "/glove-box-damper",
    label: "Browse air and oil models",
  },
  {
    q: "Can two dampers with the same torque replace each other?",
    a: "Matching torque alone does not establish interchangeability. Compare the speed and temperature used for the torque measurement, the damping direction, the shaft or gear interface and the mounting dimensions. Verify the motion with a sample in the actual assembly.",
    href: "/glossary",
    label: "Check engineering terms",
  },
  {
    q: "How should I compare cycle life ratings?",
    a: "A rating of ≥50,000 cycles means at least 50,000 cycles under the specified test conditions. Ask how one cycle is defined, which load, speed and temperature were used, and how performance was checked after cycling. Use the rating for the specific model you plan to test.",
    href: "/contact?application=Cycle+life+test+conditions",
    label: "Request model test conditions",
  },
] as const;

export function selectionText(base: string) {
  return selectionQuestions.map(({ q, a, label, href }) =>
    `### ${q}\n${a}\n[${label}](${base}${href})`
  ).join("\n\n");
}
