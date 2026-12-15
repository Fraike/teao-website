"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CATEGORIES } from "@/lib/constants";
import { getDamperInquiryUrl } from "@/lib/growth-content";

type Option = {
  slug: string;
  model: string;
  category: string;
  image: string;
  url: string;
  specs: Record<string, string | null | undefined>;
};

export function Comparison({ options }: { options: Option[] }) {
  const params = useSearchParams();
  const families = CATEGORIES.filter(c => options.some(p => p.category === c.slug));
  const category = families.find(c => c.slug === params.get("category"))?.slug ?? families[0]?.slug;
  const available = options.filter(p => p.category === category);
  const requested = params.getAll("model").slice(0, 3);
  const selected: Option[] = [];
  for (const slug of requested) {
    const item = available.find(p => p.slug === slug);
    if (item && !selected.includes(item)) selected.push(item);
  }
  for (const p of available) {
    if (selected.length >= 2) break;
    if (!selected.includes(p)) selected.push(p);
  }

  function update(family: string, slugs: string[]) {
    const query = new URLSearchParams({ category: family });
    slugs.filter(Boolean).forEach(slug => query.append("model", slug));
    window.history.replaceState(null, "", "/compare?" + query);
  }

  if (!category || !selected.length) return <p>No products are currently available.</p>;
  const fields = Object.keys(selected[0].specs).filter(key => selected.some(p => p.specs[key]));
  const models = selected.map(p => p.model).join(", ");

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {families.map(c => (
          <button type="button" key={c.slug} aria-pressed={category === c.slug}
            className="rounded-full border border-gray-200 px-4 py-2 text-sm font-semibold hover:border-orange-500 aria-pressed:border-gray-900 aria-pressed:bg-gray-900 aria-pressed:text-white"
            onClick={() => update(c.slug, [])}>{c.name}</button>
        ))}
      </div>
      <div className="my-6 grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].slice(0, available.length).map(i => (
          <label key={i} className="text-sm font-semibold text-slate-600">
            Model {i + 1}{i === 2 && " (optional)"}
            <select className="mt-2 block w-full rounded-lg border border-gray-300 bg-white p-3 text-base text-slate-900"
              value={selected[i]?.slug ?? ""}
              onChange={event => {
                const slugs = selected.map(p => p.slug);
                slugs[i] = event.target.value;
                update(category, slugs);
              }}>
              {i === 2 && <option value="">No third model</option>}
              {available.map(p => <option key={p.slug} value={p.slug} disabled={selected.includes(p) && selected[i] !== p}>{p.model}</option>)}
            </select>
          </label>
        ))}
      </div>
      <div className="overflow-x-auto rounded-xl border border-slate-200" tabIndex={0} role="region" aria-label="Model specifications">
        <table className="w-full table-fixed text-center text-sm" style={{ minWidth: 144 + 164 * selected.length }}>
          <caption className="sr-only">Specifications for {models}</caption>
          <thead>
            <tr>
              <th scope="col" className="sticky left-0 w-36 bg-white p-4 text-left md:w-52">Model</th>
              {selected.map(p => (
                <th scope="col" key={p.slug} className="p-4">
                  <Link href={p.url} className="text-base text-orange-700 hover:underline">
                    {p.image && <Image src={p.image} width={108} height={92} alt="" className="mx-auto mb-3 h-24 object-contain" />}
                    {p.model} ↗
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {fields.map(key => (
              <tr key={key} className="border-t border-slate-100 odd:bg-slate-50 even:bg-white">
                <th scope="row" className="sticky left-0 bg-inherit p-4 text-left font-semibold text-slate-700">{key}</th>
                {selected.map(p => <td className="p-3 tabular-nums" key={p.slug}>{p.specs[key] || "—"}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-5">
        <p className="max-w-xl text-sm text-slate-600">A dash means the value is not listed. Check the model drawing and confirm test conditions before selecting a sample.</p>
        <Link className="btn btn-primary" href={getDamperInquiryUrl(category, "Model comparison", models)} data-analytics-event="cta_click" data-analytics-source="comparison" data-analytics-target-type="category" data-analytics-target-id={category}>Ask about these models</Link>
      </div>
    </>
  );
}
