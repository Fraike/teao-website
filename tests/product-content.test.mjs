import assert from "node:assert/strict";
import test from "node:test";
import { cycleLifeLabel, mapDbProduct, productOverview, relatedModels, specificationRows } from "../src/lib/products.ts";

const gear = mapDbProduct({
  model: "RD-T036", slug: "rd-t036", category: "gear-damper", isActive: 1,
  specifications: JSON.stringify({ "尺寸": "φ16.25", "Teeth Outer Diameter": "13 mm", "Outer Diameter": "13 mm", Teeth: "11", Module: "1" }),
  torque: '{"min":200,"max":1500,"unit":"gf.cm"}',
  durability: '{"cycles":50000}',
});

test("gear copy separates gear diameter from general dimensions and omits cycle claims", () => {
  const { description, meta } = productOverview(gear);
  assert.match(description, /rotary damper/);
  assert.match(meta, /200–1500 gf.cm/);
  assert.match(description, /outside diameter of 13 mm/);
  assert.doesNotMatch(description, /16.25|50000|cycles/);
  const rows = specificationRows(gear.specifications);
  assert.equal(rows[0].label, "Gear Outside Diameter");
  assert.equal(rows.filter(row => row.value === "13 mm").length, 1);
  assert.ok(rows.some(row => row.value === "φ16.25"));
});

test("editor copy wins and absent torque is never fabricated", () => {
  const p = { ...gear, torque: undefined };
  assert.doesNotMatch(productOverview(p).description, /torque/);
  const custom = productOverview({ ...p, description: "Edited copy.", seo_description: "Edited snippet." });
  assert.equal(custom.description, "Edited copy.");
  assert.equal(custom.meta, "Edited snippet.");
});

test("force, bore and stroke use independent specifications", () => {
  const make = (category, specifications) => productOverview({ ...gear, category, name: "Example", torque: undefined, specifications }).description;
  assert.match(make("latch", { "操作力": "3.5 N" }), /operating force of 3.5 N/);
  assert.match(make("axial-damper", { "内径": "φ3.3" }), /inner diameter is 3.3 mm/);
  assert.match(make("glove-box-damper", { "行程": "50 mm", "原理类型": "Air" }), /air-damped.*stroke is 50 mm/);
});

test("only active peers qualify and matching geometry ranks first", () => {
  const rows = [gear, { ...gear, slug: "inactive", isActive: false }, { ...gear, slug: "other", category: "other" },
    { ...gear, slug: "different", specifications: {} }, { ...gear, slug: "match" }];
  assert.deepEqual(relatedModels(gear, rows).map(p => p.slug), ["match", "different"]);
});

test("cycle labels use the model rating without inventing missing ratings", () => {
  assert.equal(cycleLifeLabel(gear), "≥ 50,000 cycles");
  assert.equal(cycleLifeLabel({ durability: { cycles: 60000 } }), "≥ 60,000 cycles");
  assert.equal(cycleLifeLabel({}), undefined);
});
