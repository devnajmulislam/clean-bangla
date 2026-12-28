import type { WasteCategory } from "@/types/wasteCategory";

export const HOMEPAGE_CATEGORY_LIMIT = 6;
export const PUBLIC_CATEGORIES_PAGE_LIMIT = 12;

export function filterActiveCategories(
  categories: readonly WasteCategory[],
): WasteCategory[] {
  return categories.filter((category) => category.isActive === true);
}

export function selectHomepageCategories(
  categories: readonly WasteCategory[],
): WasteCategory[] {
  return filterActiveCategories(categories).slice(0, HOMEPAGE_CATEGORY_LIMIT);
}

export function buildCategoryLearnMoreHref(categoryName: string): string {
  const trimmed = categoryName.trim();
  if (!trimmed) {
    return "/waste-categories";
  }
  return `/waste-categories?search=${encodeURIComponent(trimmed)}`;
}
