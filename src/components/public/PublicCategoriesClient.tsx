"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Leaf,
  RefreshCw,
  Search,
} from "lucide-react";
import { listPublicCategoriesPaginated } from "@/services/collectionRequest.service";
import {
  filterActiveCategories,
  PUBLIC_CATEGORIES_PAGE_LIMIT,
} from "@/lib/public-categories";
import type { WasteCategory } from "@/types/wasteCategory";

export interface PublicCategoriesClientProps {
  initialSearch?: string;
}

export function PublicCategoriesClient({
  initialSearch = "",
}: PublicCategoriesClientProps) {
  const [categories, setCategories] = useState<WasteCategory[]>([]);
  const [searchInput, setSearchInput] = useState(initialSearch);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [sortBy, setSortBy] = useState<"name" | "pricePerKg" | "createdAt">(
    "name"
  );
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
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
    listPublicCategoriesPaginated({
      search: searchQuery || undefined,
      page,
      limit: PUBLIC_CATEGORIES_PAGE_LIMIT,
      sortBy,
      sortOrder,
    })
      .then((response) => {
        if (!active) return;
        setCategories(filterActiveCategories(response.data));
        setTotalPages(Math.max(1, response.meta.totalPages));
        setTotal(response.meta.total);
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
  }, [searchQuery, page, sortBy, sortOrder, refreshTick]);

  const handleSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const next = searchInput.trim();
    setPage(1);
    setSearchQuery(next);
    if (typeof window !== "undefined") {
      window.history.replaceState(
        null,
        "",
        next
          ? `/waste-categories?search=${encodeURIComponent(next)}`
          : "/waste-categories",
      );
    }
  };

  const handleClearSearch = () => {
    setSearchInput("");
    setSearchQuery("");
    setPage(1);
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", "/waste-categories");
    }
  };

  return (
    <div className="space-y-8">
      {/* Search & Sort Controls */}
      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <form
          onSubmit={handleSearchSubmit}
          className="flex min-w-0 flex-1 flex-wrap items-center gap-2 sm:flex-nowrap"
        >
          <div className="relative min-w-0 flex-1 basis-48">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search waste categories..."
              aria-label="Search waste categories"
              className="w-full rounded-xl border border-input bg-background py-2 pr-3 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
          </div>
          <button
            type="submit"
            className="shrink-0 rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground transition hover:bg-brand-hover"
          >
            Search
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <label
            htmlFor="category-sort"
            className="shrink-0 text-xs font-medium text-muted-foreground"
          >
            Sort by:
          </label>
          <select
            id="category-sort"
            value={`${sortBy}:${sortOrder}`}
            onChange={(e) => {
              const [field, order] = e.target.value.split(":") as [
                "name" | "pricePerKg" | "createdAt",
                "asc" | "desc",
              ];
              setSortBy(field);
              setSortOrder(order);
              setPage(1);
            }}
            className="min-w-0 flex-1 rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground focus:border-brand focus:outline-none sm:flex-initial"
          >
            <option value="name:asc">Name (A-Z)</option>
            <option value="name:desc">Name (Z-A)</option>
            <option value="pricePerKg:asc">Price (Low to High)</option>
            <option value="pricePerKg:desc">Price (High to Low)</option>
          </select>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((item) => (
            <div
              key={item}
              className="overflow-hidden rounded-2xl border border-border bg-card p-4"
            >
              <div className="h-44 w-full animate-pulse rounded-xl bg-muted" />
              <div className="mt-4 h-5 w-1/2 animate-pulse rounded bg-muted" />
              <div className="mt-2 h-4 w-full animate-pulse rounded bg-muted/60" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-6 text-center">
          <p className="text-sm font-medium text-destructive">{error}</p>
          <button
            type="button"
            onClick={() => void loadCategories()}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-destructive/30 bg-background px-3.5 py-2 text-xs font-semibold text-destructive hover:bg-destructive/10"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Try Again
          </button>
        </div>
      ) : categories.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-10 text-center">
          <Leaf className="mx-auto h-8 w-8 text-brand" />
          <h2 className="mt-3 text-base font-semibold text-foreground">
            No active waste categories found
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {searchQuery
              ? `No categories matched "${searchQuery}". Try a different search term.`
              : "There are currently no active waste categories available."}
          </p>
          {searchQuery && (
            <button
              type="button"
              onClick={handleClearSearch}
              className="mt-4 rounded-xl border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-accent"
            >
              Clear Search
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium text-muted-foreground">
              Showing {categories.length} of {total} active categories
            </p>
            {searchQuery && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="text-xs font-semibold text-brand hover:underline"
              >
                Show all active categories
              </button>
            )}
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => (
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
                    <h2 className="min-w-0 flex-1 break-words [overflow-wrap:anywhere] text-lg font-semibold text-foreground">
                      {category.name}
                    </h2>
                    <span className="shrink-0 rounded-full bg-brand/10 px-2.5 py-1 text-xs font-semibold text-brand">
                      BDT {category.pricePerKg}/kg
                    </span>
                  </div>
                  <p className="mt-2 flex-1 break-words [overflow-wrap:anywhere] text-sm leading-relaxed text-muted-foreground">
                    {category.description}
                  </p>
                  {category.acceptedWaste.length > 0 && (
                    <div className="mt-4">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        Accepted Items
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {category.acceptedWaste.map((item) => (
                          <span
                            key={item}
                            className="break-words rounded-md bg-muted px-2 py-0.5 text-xs text-foreground/80"
                          >
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="mt-5 border-t border-border pt-4">
                    <Link
                      href="/dashboard/request-pickup"
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:text-brand-hover"
                    >
                      Request Pickup
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-3 py-1.5 text-sm font-medium text-foreground disabled:opacity-50"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>
              <span className="text-sm text-muted-foreground">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-3 py-1.5 text-sm font-medium text-foreground disabled:opacity-50"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
