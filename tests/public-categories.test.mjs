import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  buildCategoryLearnMoreHref,
  filterActiveCategories,
  HOMEPAGE_CATEGORY_LIMIT,
  PUBLIC_CATEGORIES_PAGE_LIMIT,
  selectHomepageCategories,
} from "../src/lib/public-categories.ts";

function makeCategory(idx, isActive = true) {
  return {
    id: `cat-${idx}`,
    name: idx === 1 ? "Plastic & PET Bottles" : `Category ${idx}`,
    description: `Description for category ${idx}`,
    image: `https://clean-bangla.vercel.app/categories/cat-${idx}.svg`,
    acceptedWaste: [`Item ${idx}`],
    pricePerKg: 10 + idx,
    isActive,
    createdAt: "2026-12-28T00:00:00.000Z",
    updatedAt: "2026-12-28T00:00:00.000Z",
  };
}

test("selectHomepageCategories keeps active categories only and caps homepage grid at 6", () => {
  const input = [
    makeCategory(1, false),
    ...Array.from({ length: 12 }, (_, i) => makeCategory(i + 2, true)),
    makeCategory(99, false),
  ];

  const active = filterActiveCategories(input);
  assert.equal(active.length, 12);
  assert.equal(active.every((c) => c.isActive === true), true);

  const homepage = selectHomepageCategories(input);
  assert.equal(homepage.length, HOMEPAGE_CATEGORY_LIMIT);
  assert.equal(homepage.length, 6);
  assert.equal(homepage.every((c) => c.isActive === true), true);
  assert.equal(homepage[0].id, "cat-2");
});

test("buildCategoryLearnMoreHref encodes category name for /waste-categories destination", () => {
  assert.equal(
    buildCategoryLearnMoreHref("Plastic & PET Bottles"),
    "/waste-categories?search=Plastic%20%26%20PET%20Bottles",
  );
  assert.equal(buildCategoryLearnMoreHref("   "), "/waste-categories");
  assert.equal(PUBLIC_CATEGORIES_PAGE_LIMIT, 12);
});

test("all 12 category SVGs and Learn More homepage integration exist", () => {
  const rootDir = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "..",
  );

  const expectedSvgs = [
    "plastic-pet.svg",
    "paper-cardboard.svg",
    "metal-aluminum.svg",
    "glass-bottles.svg",
    "organic-waste.svg",
    "e-waste.svg",
    "textile-fabric.svg",
    "used-cooking-oil.svg",
    "household-hazardous.svg",
    "construction-demolition.svg",
    "garden-green.svg",
    "rubber-tire.svg",
  ];
  for (const svg of expectedSvgs) {
    assert.equal(
      fs.existsSync(path.join(rootDir, "public/categories", svg)),
      true,
      `Missing category SVG: ${svg}`,
    );
  }

  const homeTsx = fs.readFileSync(
    path.join(rootDir, "src/components/public/HomeCategoriesSection.tsx"),
    "utf8",
  );
  assert.equal(homeTsx.includes("Learn More"), true);
  assert.equal(homeTsx.includes("buildCategoryLearnMoreHref"), true);
  assert.equal(homeTsx.includes("selectHomepageCategories"), true);

  const publicTsx = fs.readFileSync(
    path.join(rootDir, "src/components/public/PublicCategoriesClient.tsx"),
    "utf8",
  );
  assert.equal(publicTsx.includes("PUBLIC_CATEGORIES_PAGE_LIMIT"), true);
  assert.equal(publicTsx.includes("filterActiveCategories"), true);
});
