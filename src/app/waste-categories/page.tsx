import type { Metadata } from "next";
import { PublicCategoriesClient } from "@/components/public/PublicCategoriesClient";

export const metadata: Metadata = {
  title: "Waste Categories",
  description:
    "Browse active CleanBangla waste categories, accepted items, and per-kilogram pickup pricing.",
};

export default async function WasteCategoriesPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string | string[] }>;
}) {
  const resolvedSearchParams = await searchParams;
  const initialSearch =
    typeof resolvedSearchParams?.search === "string"
      ? resolvedSearchParams.search.trim()
      : "";

  return (
    <main className="flex-1 bg-background py-12 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 max-w-2xl">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Waste Categories &amp; Pricing
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
            Explore currently active waste categories, accepted materials, and
            transparent per-kilogram rates.
          </p>
        </div>
        <PublicCategoriesClient key={initialSearch} initialSearch={initialSearch} />
      </div>
    </main>
  );
}
