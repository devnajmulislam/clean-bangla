import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Leaf, Recycle, ShieldCheck, Truck } from "lucide-react";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Learn about CleanBangla's mission to simplify scheduled waste collection and responsible recycling.",
};

const PILLARS = [
  {
    title: "Structured Doorstep Collection",
    description:
      "Customers select active waste categories, enter estimated weights, and schedule pickups in supported service areas.",
    icon: Truck,
  },
  {
    title: "Verified Weighing & Fair Pricing",
    description:
      "Assigned operators weigh each waste category on collection so final fees reflect actual collected quantities using saved snapshot rates.",
    icon: ShieldCheck,
  },
  {
    title: "Accountable Recycling Processing",
    description:
      "After payment, operators record recyclable and non-recyclable weights per category so every request is tracked through completion.",
    icon: Recycle,
  },
];

export default function AboutPage() {
  return (
    <main className="flex-1 bg-background py-12 sm:py-16">
      <div className="mx-auto max-w-5xl space-y-12 px-4 sm:px-6 lg:px-8">
        <section className="rounded-3xl border border-border/80 bg-gradient-to-br from-brand-tint via-card to-card p-8 shadow-xs dark:from-[#132517] dark:via-card dark:to-card sm:p-12">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/25 bg-brand/10 px-3 py-1 text-xs font-semibold text-brand">
            <Leaf className="h-3.5 w-3.5" />
            About CleanBangla
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Making Responsible Waste Collection Simple and Transparent
          </h1>
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            CleanBangla is a Smart Waste Collection &amp; Recycling Platform
            designed to connect households and businesses with scheduled waste
            pickup, transparent weight-based pricing, and accountable recycling
            sorting.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/services"
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-brand-foreground transition hover:bg-brand-hover"
            >
              Explore Services
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/waste-categories"
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-5 py-2.5 text-sm font-semibold text-foreground transition hover:border-brand/40 hover:bg-accent"
            >
              View Waste Categories
            </Link>
          </div>
        </section>

        <section className="grid gap-6 md:grid-cols-3">
          {PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="rounded-2xl border border-border bg-card p-6 shadow-xs"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand/10 text-brand">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-lg font-semibold text-foreground">
                  {pillar.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {pillar.description}
                </p>
              </div>
            );
          })}
        </section>

        <section className="rounded-2xl border border-border bg-card p-6 sm:p-8">
          <h2 className="text-xl font-bold text-foreground">
            How Our Platform Works Together
          </h2>
          <div className="mt-4 grid gap-4 text-sm text-muted-foreground sm:grid-cols-3">
            <div className="rounded-xl bg-muted/50 p-4">
              <p className="font-semibold text-foreground">Customers</p>
              <p className="mt-1">
                Submit pickup requests, track status updates, complete online
                payments, and review recycling summaries.
              </p>
            </div>
            <div className="rounded-xl bg-muted/50 p-4">
              <p className="font-semibold text-foreground">Operators</p>
              <p className="mt-1">
                Confirm pickup schedules, weigh collected waste accurately, and
                record recyclable vs. non-recyclable processing.
              </p>
            </div>
            <div className="rounded-xl bg-muted/50 p-4">
              <p className="font-semibold text-foreground">Administrators</p>
              <p className="mt-1">
                Manage waste categories, service areas, operator accounts,
                request approvals, and platform analytics.
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
