import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  HelpCircle,
  Leaf,
  Recycle,
  Scale,
  ShieldCheck,
  Sprout,
  Truck,
} from "lucide-react";
import { HomeCategoriesSection } from "@/components/public/HomeCategoriesSection";

const WHY_CHOOSE_ITEMS = [
  {
    title: "Convenient Doorstep Pickup",
    description:
      "Select your waste categories, choose a supported service area, and schedule a pickup date and time that fits your routine.",
    icon: Truck,
  },
  {
    title: "Transparent Weight-Based Pricing",
    description:
      "Every category shows its per-kilogram rate upfront. Final fees are calculated from actual weighed waste recorded during collection.",
    icon: Scale,
  },
  {
    title: "Responsible Recycling & Tracking",
    description:
      "Follow every stage from approval and collection to payment and verified recyclable vs. non-recyclable processing.",
    icon: Recycle,
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Choose waste categories",
    description:
      "Select one or more active waste categories and enter your estimated weight.",
    icon: Leaf,
  },
  {
    step: "02",
    title: "Submit pickup request",
    description:
      "Provide your pickup address, service area, and preferred pickup date and time.",
    icon: ClipboardList,
  },
  {
    step: "03",
    title: "Operator collects waste",
    description:
      "An assigned operator schedules the visit, weighs each category, and records collection.",
    icon: CalendarCheck,
  },
  {
    step: "04",
    title: "Complete payment",
    description:
      "Review your final fee based on actual collected weights and pay securely online.",
    icon: CreditCard,
  },
  {
    step: "05",
    title: "Waste gets processed for recycling",
    description:
      "Operators sort and record recyclable and non-recyclable weights to complete your request.",
    icon: ShieldCheck,
  },
];

const SEPARATION_TIPS = [
  {
    title: "Dry Recyclables",
    description:
      "Keep paper, cardboard, clean plastic bottles, and metal cans dry and free from food residue so they remain recyclable.",
  },
  {
    title: "Organic & Compostable Waste",
    description:
      "Separate kitchen scraps and garden trimmings from plastics and metals to prevent contamination and support composting.",
  },
  {
    title: "Hazardous & Special Items",
    description:
      "Never mix batteries, electronics, medical waste, or chemicals into household bags. Ask our Waste Assistant or local authorities for safe disposal guidance.",
  },
];

const SUSTAINABLE_HABITS = [
  "Carry reusable cloth or jute bags to cut down single-use plastic packaging.",
  "Rinse and flatten plastic bottles and cartons before storing them for pickup.",
  "Repair, donate, or repurpose usable household items before discarding them.",
  "Keep separate labeled bins at home for dry recyclables and organic waste.",
];

const FAQ_ITEMS = [
  {
    question: "How is my final pickup fee calculated?",
    answer:
      "You see an estimated fee when submitting your request based on your estimated weight and the category price per kg. When the operator collects your waste, they weigh each category and the final fee is calculated using the same snapshot price per kg.",
  },
  {
    question: "Can I request a pickup for multiple waste categories at once?",
    answer:
      "Yes. You can select multiple active waste categories in a single pickup request and enter an estimated weight for each one.",
  },
  {
    question: "When do I pay for a collection request?",
    answer:
      "Payment is made after the operator collects and weighs your waste and your request moves to the Awaiting Payment stage.",
  },
  {
    question: "How can I check what waste goes into which category?",
    answer:
      "You can browse the Waste Categories page or open the floating Waste Assistant in the bottom-right corner to ask questions about sorting and accepted items.",
  },
];

export default function HomePage() {
  return (
    <main className="flex-1 bg-background">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-900 text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-800/60 px-3.5 py-1 text-xs font-medium text-emerald-100">
              <Recycle className="h-3.5 w-3.5 text-emerald-300" />
              Smart Waste Collection &amp; Recycling Platform
            </span>
            <h1 className="mt-5 text-3xl font-bold tracking-tight text-white sm:text-5xl">
              Scheduled Waste Pickup &amp; Transparent Recycling for Cleaner
              Communities
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-emerald-100/90 sm:text-lg">
              CleanBangla connects households and businesses with scheduled
              waste collection, fair per-kilogram pricing, and verified
              recycling processing from doorstep to completion.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/dashboard/request-pickup"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-6 py-3 text-sm font-semibold text-slate-950 shadow-sm transition hover:bg-emerald-400"
              >
                Request Pickup
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/waste-categories"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-300/40 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-xs transition hover:bg-white/20"
              >
                Explore Waste Categories
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-emerald-400/20 bg-white/10 p-6 backdrop-blur-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-300">
                  <Sprout className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">
                    End-to-End Recycling Workflow
                  </p>
                  <p className="text-xs text-emerald-100/80">
                    Tracked at every step
                  </p>
                </div>
              </div>
              <ul className="mt-6 space-y-3 text-sm text-emerald-50">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
                  <span>Select active categories &amp; supported areas</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
                  <span>Actual weight verification by assigned operators</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
                  <span>Secure online payment after waste collection</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
                  <span>Category-wise recycling breakdown in your dashboard</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Active Waste Categories (from Backend) */}
      <HomeCategoriesSection />

      {/* Why Choose CleanBangla */}
      <section
        id="services"
        className="border-t border-border bg-muted/30 py-16 sm:py-20"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Why Choose CleanBangla
            </h2>
            <p className="mt-2 text-sm text-muted-foreground sm:text-base">
              Designed to make household and commercial waste collection
              predictable, accountable, and environmentally responsible.
            </p>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {WHY_CHOOSE_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-border bg-card p-6 shadow-xs"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-foreground">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="border-t border-border bg-background py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              How CleanBangla Works
            </h2>
            <p className="mt-2 text-sm text-muted-foreground sm:text-base">
              A clear five-step workflow from submitting your pickup request to
              verified recycling completion.
            </p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {HOW_IT_WORKS_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="flex flex-col rounded-2xl border border-border bg-card p-5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold tracking-wider text-emerald-700 dark:text-emerald-400">
                      STEP {item.step}
                    </span>
                    <Icon className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                  </div>
                  <h3 className="mt-3 text-base font-semibold text-foreground">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Recycling Awareness */}
      <section className="border-t border-border bg-emerald-50/50 py-16 sm:py-20 dark:bg-emerald-950/20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Recycling &amp; Waste Separation Awareness
            </h2>
            <p className="mt-2 text-sm text-muted-foreground sm:text-base">
              Proper sorting at the source keeps recyclable materials clean and
              reduces landfill waste.
            </p>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {SEPARATION_TIPS.map((tip) => (
              <div
                key={tip.title}
                className="rounded-2xl border border-emerald-600/20 bg-card p-6"
              >
                <h3 className="text-base font-semibold text-foreground">
                  {tip.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {tip.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Additional Section 1: Sustainable Living */}
      <section className="border-t border-border bg-background py-16 sm:py-20">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <Sprout className="h-3.5 w-3.5" />
              Sustainable Living
            </span>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Small Daily Habits Make Recycling Easier
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              Reducing waste starts before pickup day. Adopting simple sorting
              and reuse practices helps keep more material in the recycling
              stream.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:col-span-7">
            {SUSTAINABLE_HABITS.map((habit) => (
              <div
                key={habit}
                className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4"
              >
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <p className="text-sm leading-relaxed text-foreground">
                  {habit}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Additional Section 2: Frequently Asked Questions */}
      <section className="border-t border-border bg-muted/30 py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
            <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Frequently Asked Questions
            </h2>
          </div>
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {FAQ_ITEMS.map((faq) => (
              <div
                key={faq.question}
                className="rounded-2xl border border-border bg-card p-6"
              >
                <h3 className="text-base font-semibold text-foreground">
                  {faq.question}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {faq.answer}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-12 flex flex-col items-start justify-between gap-4 rounded-2xl bg-emerald-800 p-6 text-white sm:flex-row sm:items-center sm:p-8">
            <div>
              <h3 className="text-lg font-semibold">
                Ready to schedule a waste pickup?
              </h3>
              <p className="mt-1 text-sm text-emerald-100">
                Check supported service areas or submit a pickup request in
                minutes.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/services"
                className="rounded-xl border border-emerald-300/40 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                View Service Areas
              </Link>
              <Link
                href="/dashboard/request-pickup"
                className="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-emerald-900 transition hover:bg-emerald-50"
              >
                Request Pickup
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
