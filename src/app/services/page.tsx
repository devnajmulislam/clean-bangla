import type { Metadata } from "next";
import { ServicesClient } from "@/components/public/ServicesClient";

export const metadata: Metadata = {
  title: "Services",
  description:
    "Explore CleanBangla waste pickup workflow, recycling process, and supported service areas.",
};

export default function ServicesPage() {
  return (
    <main className="flex-1 bg-background py-12 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 max-w-2xl">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Waste Collection &amp; Recycling Services
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
            CleanBangla provides scheduled waste collection, weight-verified
            pricing, and accountable recycling across our supported service
            areas.
          </p>
        </div>
        <ServicesClient />
      </div>
    </main>
  );
}
