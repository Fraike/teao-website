import type { Metadata } from "next";
import Link from "next/link";
import { ToolHeading } from "@/components/products/SelectionTools";

export const metadata: Metadata = {
  title: "Damper Glossary | Gear Geometry, Torque and Motion",
  description: "Read TEAO product drawings and specifications with definitions of gear module, damping torque, stroke, mounting dimensions and operating force.",
  alternates: { canonical: "/glossary" },
};

const groups = [
  { title: "Motion control", id: "motion", terms: [
    ["Rotary damper", "A component that resists rotation to slow a moving part. TEAO lists its geared rotary dampers under Gear Dampers.", "/gear-damper"],
    ["Axial damper", "Also called a barrel damper. A compact damper that acts along the rotation axis of a hinge or shaft.", "/axial-damper"],
    ["Glove box damper", "A damper that slows the opening of a glove compartment door.", "/glove-box-damper"],
    ["Latch", "A mechanism that holds a panel closed until it is released. A damper can control the panel’s motion after release.", "/latch"],
  ] },
  { title: "Load and travel", id: "load", terms: [
    ["Damping torque", "Resistance to rotation. Compare values at the same speed and temperature and convert them to the same unit.", "/torque-converter"],
    ["Damping direction", "The direction in which resistance acts. A bidirectional damper resists both directions. Specify the viewing side when describing clockwise rotation."],
    ["Operating force", "The force required to operate a mechanism, stated in newtons (N). Check the point and direction of application."],
    ["Stroke", "The distance a moving part travels between its working positions. Check the available travel in the assembled product."],
    ["Cycle life", "The number of operating cycles under specified test conditions. Compare loads, speeds and temperatures before comparing cycle counts."],
  ] },
  { title: "Gear geometry", id: "geometry", terms: [
    ["Gear module", "Pitch diameter divided by the number of teeth, expressed in millimetres. Check the module and pressure angle of both mating parts."],
    ["Tooth count", "The number of teeth around the gear. Together with the module, it determines the pitch diameter."],
    ["Pressure angle", "The angle between the line of action and the tangent to the pitch circles at the pitch point."],
    ["Gear outside diameter", "The diameter across the tooth tips. Use the drawing to distinguish it from the pitch diameter and the housing diameter."],
    ["Housing diameter", "The diameter of the damper body. Mounting tabs may extend beyond this dimension."],
    ["Overall width", "The full span between the outermost edges in the indicated view, including mounting tabs where shown."],
  ] },
];

export default function Glossary() {
  return (
    <div className="shell pb-24 pt-28">
      <ToolHeading path="/glossary" title="Damper glossary" intro="Use these terms to read a drawing, compare specifications or describe your mechanism to our engineers." />
      <div className="grid items-start gap-8 md:grid-cols-[220px_1fr]">
        <nav aria-label="Glossary sections" className="flex flex-wrap gap-4 text-sm font-semibold text-orange-700 md:sticky md:top-24 md:flex-col">
          {groups.map(g => <a key={g.id} href={"#" + g.id}>{g.title} ↓</a>)}
        </nav>
        <div>{groups.map(g => (
          <section key={g.id} id={g.id} className="mb-12 scroll-mt-24">
            <h2 className="rounded-lg bg-slate-100 px-5 py-4 text-xl font-bold">{g.title}</h2>
            <dl className="divide-y divide-slate-200">
              {g.terms.map(([term, text, href]) => (
                <div className="grid gap-2 p-5 md:grid-cols-[30%_1fr]" key={term}>
                  <dt className="font-bold">{href ? <Link className="text-orange-700 hover:underline" href={href}>{term} ↗</Link> : term}</dt>
                  <dd className="leading-relaxed text-slate-600">{text}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}</div>
      </div>
    </div>
  );
}
