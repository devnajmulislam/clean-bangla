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
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-lg font-semibold text-slate-900">
                {stage.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {stage.description}
              </p>
            </div>
          );
        })}
      </section>

      {/* Supported Service Areas */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900">
              <MapPin className="h-5 w-5 text-emerald-700" />
              Supported Service Areas
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Active pickup zones currently confirmed by CleanBangla.
            </p>
          </div>
          <Link
            href="/dashboard/request-pickup"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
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
                className="h-28 animate-pulse rounded-xl bg-slate-100"
              />
            ))}
          </div>
        ) : error ? (
          <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-5 text-center">
            <p className="text-sm font-medium text-red-800">{error}</p>
            <button
              type="button"
              onClick={() => void loadData()}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-red-100 px-3 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-200"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        ) : areas.length === 0 ? (
          <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-6 text-center">
            <p className="text-sm text-slate-600">
              No active service areas are currently listed.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {areas.map((area) => (
              <div
                key={area.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-semibold text-slate-900">
                    {area.name}
                  </h3>
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-800">
                    Active
                  </span>
                </div>
                <p className="mt-1 text-xs font-medium text-slate-500">
                  {area.city}, {area.district}
                </p>
                {area.description && (
                  <p className="mt-2 text-sm text-slate-600">
                    {area.description}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Active Categories Overview */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900">
              <Recycle className="h-5 w-5 text-emerald-700" />
              Active Waste Categories
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Categories currently accepted for collection and recycling.
            </p>
          </div>
          <Link
            href="/waste-categories"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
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
                className="h-24 animate-pulse rounded-xl bg-slate-100"
              />
            ))}
          </div>
        ) : categories.length === 0 && !error ? (
          <p className="mt-6 text-sm text-slate-600">
            No active waste categories are currently available.
          </p>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.slice(0, 6).map((cat) => (
              <div
                key={cat.id}
                className="flex items-center gap-3.5 rounded-xl border border-slate-200 p-3.5"
              >
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-slate-100">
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
                  <h3 className="truncate text-sm font-semibold text-slate-900">
                    {cat.name}
                  </h3>
                  <p className="text-xs font-medium text-emerald-700">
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
