import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseCatalogProductQuery } from "./catalog.validation";
import { buildProductWhere } from "./catalog.service";
import { validatePriceRange } from "./components/CatalogFilters";

describe("catalog multi-select filters", () => {
  it("keeps repeated choices and combines groups with AND", () => {
    const query = parseCatalogProductQuery(new URLSearchParams(
      "category=figures&category=parts&material=PLA&material=PETG&color=red&color=blue&search=gear&sort=price-asc&page=2"
    ));
    assert.deepEqual(query.categorySlugs, ["figures", "parts"]);
    assert.deepEqual(query.materials, ["PLA", "PETG"]);
    assert.deepEqual(query.colors, ["red", "blue"]);
    assert.equal(query.page, 2);
    assert.equal(query.sort, "price-asc");
    assert.deepEqual(buildProductWhere(query), {
      isPublished: true,
      category: { slug: { in: ["figures", "parts"] } },
      materialOptions: { hasSome: ["PLA", "PETG"] },
      colorOptions: { hasSome: ["red", "blue"] },
      title: { contains: "gear", mode: "insensitive" }
    });
  });

  it("deduplicates choices and preserves legacy single-value URLs", () => {
    const query = parseCatalogProductQuery(new URLSearchParams("material=PLA&material=PLA&category=figures"));
    assert.deepEqual(query.materials, ["PLA"]);
    assert.equal(query.categorySlug, "figures");
    assert.deepEqual(buildProductWhere(query).materialOptions, { hasSome: ["PLA"] });
  });

  it("rejects negative, invalid and reversed prices on both sides", () => {
    for (const query of ["minPrice=-1", "maxPrice=-2", "minPrice=NaN", "minPrice=1e2", "maxPrice=abc", "minPrice=200&maxPrice=100"]) {
      assert.throws(() => parseCatalogProductQuery(new URLSearchParams(query)));
    }
    assert.match(validatePriceRange("-1", "10") ?? "", /неотрицательным/);
    assert.match(validatePriceRange("100", "10") ?? "", /не может/);
    assert.equal(validatePriceRange("10", "100"), null);
  });
});
