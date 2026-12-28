"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Leaf, RefreshCw } from "lucide-react";
import { listPublicCategories } from "@/services/collectionRequest.service";
import {
  buildCategoryLearnMoreHref,
  selectHomepageCategories,
} from "@/lib/public-categories";
import type { WasteCategory } from "@/types/wasteCategory";

export function HomeCategoriesSection() {
  const [categories, setCategories] = useState<WasteCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [refreshTick, setRefreshTick] = useState(0);

  const loadCategories = useCallback(() => {
    setIsLoading(true);
    setError(null);
    setRefreshTick((t) => t + 1);
  }, []);

  useEffect(() => {
    let active = true;
    listPublicCategories()
      .then((data) => {
        if (!active) return;
        setCategories(data);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load waste categories."
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshTick]);

  const displayedCategories = selectHomepageCategories(categories);

  return (
    <section
      id="waste-categories"
      className="border-t border-border bg-background py-16 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand">
              <Leaf className="h-3.5 w-3.5" />
              Active Waste Categories
            </span>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Transparent Per-Kg Pricing
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground sm:text-base">
              Browse currently active waste categories supported for scheduled
              pickup and responsible recycling.
            </p>
          </div>
          <Link
            href="/waste-categories"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:text-brand-hover"
          >
            View All Categories
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {isLoading ? (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="overflow-hidden rounded-2xl border border-border bg-card p-4"
              >
                <div className="h-44 w-full animate-pulse rounded-xl bg-muted" />
                <div className="mt-4 h-5 w-1/2 animate-pulse rounded bg-muted" />
                <div className="mt-2 h-4 w-full animate-pulse rounded bg-muted/60" />
                <div className="mt-1.5 h-4 w-3/4 animate-pulse rounded bg-muted/60" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="mt-10 rounded-2xl border border-destructive/30 bg-destructive/10 p-6 text-center">
            <p className="text-sm font-medium text-destructive">{error}</p>
            <button
              type="button"
              onClick={() => void loadCategories()}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-destructive/30 bg-background px-3.5 py-2 text-xs font-semibold text-destructive transition hover:bg-destructive/10"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Try Again
            </button>
          </div>
        ) : displayedCategories.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-border bg-card p-8 text-center">
            <p className="text-sm font-medium text-foreground">
              No active waste categories are currently available.
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Please check back later or ask our Waste Assistant for general
              recycling guidance.
            </p>
          </div>
        ) : (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {displayedCategories.map((category) => (
              <article
                key={category.id}
                className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs transition hover:border-brand/45 hover:shadow-md"
              >
                <div className="relative h-48 w-full bg-muted">
                  <Image
                    src={category.image}
                    alt={category.name}
                    fill
                    unoptimized
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover"
                  />
                </div>
                <div className="flex min-w-0 flex-1 flex-col p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="min-w-0 flex-1 break-words [overflow-wrap:anywhere] text-lg font-semibold text-foreground">
                      {category.name}
                    </h3>
                    <span className="shrink-0 rounded-full bg-brand/10 px-2.5 py-1 text-xs font-semibold text-brand">
                      BDT {category.pricePerKg}/kg
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 break-words text-sm text-muted-foreground">
                    {category.description}
                  </p>
                  {category.acceptedWaste.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {category.acceptedWaste.slice(0, 3).map((item) => (
                        <span
                          key={item}
                          className="break-words rounded-md bg-muted px-2 py-0.5 text-xs text-foreground/80"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="mt-auto pt-4">
                    <div className="border-t border-border pt-3.5">
                      <Link
                        href={buildCategoryLearnMoreHref(category.name)}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand transition-colors hover:text-brand-hover"
                      >
                        Learn More
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
