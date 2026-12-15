import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogPage, catalogUrl, pageItems } from "../src/lib/catalog-page.ts";

test("catalog pages use a clean first URL and distinct later URLs", () => {
  assert.equal(catalogPage({}), 1);
  assert.equal(catalogUrl("/products", 1), "/products");
  assert.equal(catalogUrl("/gear-damper", catalogPage({ page: "2" })), "/gear-damper?page=2");
});

test("ambiguous and invalid pages cannot silently repeat the first page", () => {
  for (const page of ["0", "-1", "1.5", "02", "1x", "", ["1", "2"], "9007199254740992"]) {
    assert.equal(catalogPage({ page }), null);
  }
});

test("catalog and schema slices cover each model exactly once", () => {
  const models = Array.from({ length: 23 }, (_, i) => i);
  assert.deepEqual([1, 2, 3].flatMap(page => pageItems(models, page)), models);
  assert.deepEqual(pageItems(models, 3), [20, 21, 22]);
  assert.deepEqual(pageItems(models, 4), []);
});
