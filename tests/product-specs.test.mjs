import assert from "node:assert/strict";
import test from "node:test";
import { cardDimension, mapDbProduct, operatingForceLabel, withUnit } from "../src/lib/products.ts";

test("unit-bearing imports and numeric entries display one unit", () => {
  assert.equal(withUnit("50 gf.cm", "gf.cm"), "50 gf.cm");
  assert.equal(withUnit("50", "gf.cm"), "50 gf.cm");
  assert.equal(withUnit("3 Kgf.cm", "kgf.cm"), "3 Kgf.cm");
  assert.equal(withUnit("12 N", "N"), "12 N");
  assert.equal(withUnit("3.5N", "N"), "3.5 N");
});

test("operating force and press force remain independent", () => {
  const latch = mapDbProduct({ category: "latch", forceRange: "6 N", hardForce: "3.5" });
  assert.equal(operatingForceLabel(latch), "6 N");
  assert.equal(latch.hard_force, "3.5");
  const range = mapDbProduct({ category: "latch", specifications: '{"操作力":"5~8 N"}' });
  assert.equal(operatingForceLabel(range), "5–8 N");
  assert.equal(range.hard_force, undefined);
});

test("legacy newtons are force while newton metres remain torque", () => {
  const map = unit => mapDbProduct({ torque: JSON.stringify({ min: 8, max: 12, unit }) });
  assert.equal(map("N").torque, undefined);
  assert.equal(operatingForceLabel(map("N")), "8 – 12 N");
  assert.equal(map("N·m").torque.unit, "N·m");
  assert.equal(operatingForceLabel(map("N·m")), undefined);
});

test("a documented gear diameter takes precedence over the general dimension", () => {
  const product = { category: "gear-damper", specifications: { "尺寸": "φ16.25", "Teeth Outer Diameter": "13 mm" } };
  assert.deepEqual(cardDimension(product), { label: "Gear OD", value: "13 mm" });
  assert.equal(product.specifications["尺寸"], "φ16.25");
});
