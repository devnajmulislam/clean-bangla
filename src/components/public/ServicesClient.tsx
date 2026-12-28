"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  CalendarCheck,
  CreditCard,
  MapPin,
  Recycle,
  RefreshCw,
  Truck,
} from "lucide-react";
import {
  listPublicCategories,
  listPublicServiceAreas,
} from "@/services/collectionRequest.service";
import type { ServiceArea } from "@/types/serviceArea";
import type { WasteCategory } from "@/types/wasteCategory";

const SERVICE_STAGES = [
  {
    title: "1. Request & Estimation",
    description:
      "Select active waste categories, enter estimated weights, choose your service area, and pick a preferred date and time.",
    icon: CalendarCheck,
  },
  {
    title: "2. Scheduled Collection",
    description:
      "Once approved and assigned, an operator visits your address, weighs each category accurately, and records collection proof.",
    icon: Truck,
  },
  {
    title: "3. Payment & Recycling",
    description:
      "Pay the final fee calculated from actual weights, then track recyclable and non-recyclable processing until completion.",
    icon: CreditCard,
  },
];

export function ServicesClient() {
  const [areas, setAreas] = useState<ServiceArea[]>([]);
  const [categories, setCategories] = useState<WasteCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [refreshTick, setRefreshTick] = useState(0);

  const loadData = useCallback(() => {
    setIsLoading(true);
    setError(null);
    setRefreshTick((t) => t + 1);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([listPublicServiceAreas(), listPublicCategories()])
      .then(([areasData, categoriesData]) => {
        if (!active) return;
        setAreas(areasData);
        setCategories(categoriesData);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Failed to load service details."
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshTick]);

  return (
    <div className="space-y-16">
      {/* Service Stages */}
      <section className="grid gap-6 md:grid-cols-3">
        {SERVICE_STAGES.map((stage) => {
          const Icon = stage.icon;
          return (
            <div
              key={stage.title}
              className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 break-words text-lg font-semibold text-foreground">
                {stage.title}
              </h2>
              <p className="mt-2 break-words text-sm leading-relaxed text-muted-foreground">
                {stage.description}
              </p>
            </div>
          );
        })}
      </section>

      {/* Supported Service Areas */}
      <section className="min-w-0 rounded-2xl border border-border bg-card p-5 sm:p-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 text-xl font-bold text-foreground">
              <MapPin className="h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400" />
              <span className="break-words">Supported Service Areas</span>
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Active pickup zones currently confirmed by CleanBangla.
            </p>
          </div>
          <Link
            href="/dashboard/request-pickup"
            className="inline-flex w-full shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 sm:w-auto"
          >
            Request Pickup
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {isLoading ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-28 animate-pulse rounded-xl bg-muted"
              />
            ))}
          </div>
        ) : error ? (
          <div className="mt-6 rounded-xl border border-destructive/30 bg-destructive/10 p-5 text-center">
            <p className="text-sm font-medium text-destructive">{error}</p>
            <button
              type="button"
              onClick={() => void loadData()}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-destructive/30 bg-background px-3 py-1.5 text-xs font-semibold text-destructive hover:bg-destructive/10"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        ) : areas.length === 0 ? (
          <div className="mt-6 rounded-xl border border-border bg-muted/40 p-6 text-center">
            <p className="text-sm text-muted-foreground">
              No active service areas are currently listed.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {areas.map((area) => (
              <div
                key={area.id}
                className="min-w-0 rounded-xl border border-border bg-muted/30 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="min-w-0 flex-1 break-words [overflow-wrap:anywhere] text-base font-semibold text-foreground">
                    {area.name}
                  </h3>
                  <span className="shrink-0 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                    Active
                  </span>
                </div>
                <p className="mt-1 break-words [overflow-wrap:anywhere] text-xs font-medium text-muted-foreground">
                  {area.city}, {area.district}
                </p>
                {area.description && (
                  <p className="mt-2 break-words [overflow-wrap:anywhere] text-sm text-muted-foreground">
                    {area.description}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Active Categories Overview */}
      <section className="min-w-0 rounded-2xl border border-border bg-card p-5 sm:p-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 text-xl font-bold text-foreground">
              <Recycle className="h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400" />
              <span className="break-words">Active Waste Categories</span>
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Categories currently accepted for collection and recycling.
            </p>
          </div>
          <Link
            href="/waste-categories"
            className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300"
          >
            Browse All Categories
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {isLoading ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-24 animate-pulse rounded-xl bg-muted"
              />
            ))}
          </div>
        ) : categories.length === 0 && !error ? (
          <p className="mt-6 text-sm text-muted-foreground">
            No active waste categories are currently available.
          </p>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.slice(0, 6).map((cat) => (
              <div
                key={cat.id}
                className="flex min-w-0 items-center gap-3.5 rounded-xl border border-border p-3.5"
              >
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-muted">
                  <Image
                    src={cat.image}
                    alt={cat.name}
                    fill
                    unoptimized
                    sizes="56px"
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="break-words [overflow-wrap:anywhere] text-sm font-semibold leading-snug text-foreground">
                    {cat.name}
                  </h3>
                  <p className="mt-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    BDT {cat.pricePerKg}/kg
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
