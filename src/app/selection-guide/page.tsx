import { selectionQuestions } from "@/content/selection-questions";
import { faqPageSchema, JsonLdScript } from "@/lib/structured-data";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { CATEGORIES } from "@/lib/constants";
import { ToolHeading } from "@/components/products/SelectionTools";

export const metadata: Metadata = {
  title: "Damper Selection Guide | From Motion to Sample Testing",
  description: "Choose a rotary, axial or glove box damper. Check torque, direction and mounting, then validate a sample in your assembly.",
  alternates: { canonical: "/selection-guide" },
};

const families = [
  ["gear-damper", "A rack or gear drives the motion", "Check gear module, tooth count and mesh clearance."],
  ["axial-damper", "A lid rotates around a hinge", "Check the shaft profile, rotation angle and space along the hinge axis."],
  ["glove-box-damper", "A compartment door drops open", "Check the attachment points and travel from closed to fully open."],
  ["latch", "A panel needs to stay closed", "Check the engagement stroke, release force and striker alignment."],
];

const steps = [
  ["Estimate the load", "For a rotating lid, record its mass, the distance from the pivot to its center of gravity and the opening angle. For a linear mechanism, record force and travel. Include the target opening time.", "/damper-torque-calculator", "Estimate torque"],
  ["Check direction and fit", "Decide whether to slow opening, closing or both. Mark the viewing direction on the drawing. Check mounting holes, shaft clearance and the full motion path before comparing models.", "/compare", "Compare dimensions"],
  ["Test a sample in the assembly", "Measure opening and closing time at the expected operating temperatures. Check the feel at both ends of travel and repeat the test after cycling. Share your drawing and acceptance criteria with TEAO.", "/contact?application=Damper+selection", "Request selection support"],
];

export default function SelectionGuide() {
  return (
    <div className="shell pb-24 pt-28">
      <ToolHeading path="/selection-guide" title="Damper selection guide" intro="Start with the motion you need to control. These four steps take you from a mechanism sketch to a sample test." />
      <h2 className="mb-5 text-2xl font-bold"><span className="mr-4 text-orange-700">01</span>Choose a product family</h2>
      <div className="grid gap-4 md:grid-cols-2">
        {families.map(([slug, motion, check]) => {
          const family = CATEGORIES.find(c => c.slug === slug)!;
          return (
            <Link key={slug} href={"/" + slug} className="group flex items-center gap-4 rounded-2xl border border-gray-200 p-4 hover:border-orange-400 sm:p-6">
              <Image src={family.image} alt="" width={110} height={110} className="aspect-square w-20 object-contain sm:w-28" />
              <div>
                <h3 className="font-semibold text-slate-900">{motion}</h3>
                <p className="my-2 text-sm leading-relaxed text-slate-600">{check}</p>
                <span className="inline-flex items-center gap-1 text-sm font-bold text-orange-700 group-hover:underline">{family.name}<ArrowUpRight size={16} /></span>
              </div>
            </Link>
          );
        })}
      </div>
      <div className="mt-10 divide-y divide-gray-200">
        {steps.map(([heading, body, href, label], i) => (
          <section key={href} className="grid items-start gap-4 py-8 lg:grid-cols-[1fr_1.5fr_auto]">
            <h2 className="text-xl font-bold"><span className="mr-4 text-orange-700">0{i + 2}</span>{heading}</h2>
            <p className="leading-relaxed text-slate-600">{body}</p>
            <Link className="font-semibold text-orange-700 hover:underline" href={href}>{label} →</Link>
          </section>
        ))}
      </div>
      <section aria-labelledby="selection-questions" className="mt-10">
        <JsonLdScript data={faqPageSchema(selectionQuestions)} />
        <h2 id="selection-questions" className="mb-5 text-2xl font-bold">Engineering questions</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {selectionQuestions.map(({ q, a, label, href }) => (
            <article key={q} className="flex flex-col rounded-2xl border border-gray-200 p-5 sm:p-6">
              <h3 className="font-bold text-slate-900">{q}</h3>
              <p className="my-3 grow text-sm leading-relaxed text-slate-600">{a}</p>
              <Link href={href} className="text-sm font-bold text-orange-700 hover:underline">{label} →</Link>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
