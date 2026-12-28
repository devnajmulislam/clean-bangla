"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Leaf, Mail, Phone } from "lucide-react";
import { listPublicCategories } from "@/services/collectionRequest.service";
import type { WasteCategory } from "@/types/wasteCategory";

export function Footer() {
  const [categories, setCategories] = useState<WasteCategory[]>([]);

  useEffect(() => {
    let active = true;
    listPublicCategories()
      .then((data) => {
        if (active) setCategories(data.slice(0, 5));
      })
      .catch(() => {
        // Keep graceful fallback link if backend is unavailable
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <footer className="border-t border-border bg-muted/30">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        {/* Brand */}
        <div className="min-w-0 space-y-3">
          <Link
            href="/"
            className="flex items-center gap-2 font-bold tracking-tight text-foreground"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white">
              <Leaf className="h-4 w-4" />
            </span>
            <span className="text-lg">CleanBangla</span>
          </Link>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Smart Waste Collection &amp; Recycling Platform connecting
            households and businesses with verified collection operators and
            transparent recycling workflows.
          </p>
        </div>

        {/* Quick Navigation */}
        <div className="min-w-0 space-y-2">
          <h3 className="text-sm font-semibold text-foreground">Quick Links</h3>
          <ul className="space-y-1.5 text-xs text-muted-foreground">
            <li>
              <Link href="/" className="hover:text-emerald-600">
                Home
              </Link>
            </li>
            <li>
              <Link href="/about" className="hover:text-emerald-600">
                About Us
              </Link>
            </li>
            <li>
              <Link href="/services" className="hover:text-emerald-600">
                Services &amp; Coverage
              </Link>
            </li>
            <li>
              <Link href="/waste-categories" className="hover:text-emerald-600">
                Waste Categories
              </Link>
            </li>
            <li>
              <Link
                href="/dashboard/request-pickup"
                className="hover:text-emerald-600"
              >
                Request Pickup
              </Link>
            </li>
          </ul>
        </div>

        {/* Dynamic Waste Categories */}
        <div className="min-w-0 space-y-2">
          <h3 className="text-sm font-semibold text-foreground">
            Waste Categories
          </h3>
          <ul className="space-y-1.5 text-xs text-muted-foreground">
            {categories.length > 0 ? (
              categories.map((cat) => (
                <li key={cat.id} className="min-w-0">
                  <Link
                    href="/waste-categories"
                    className="block break-words [overflow-wrap:anywhere] hover:text-emerald-600"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))
            ) : (
              <li>
                <Link
                  href="/waste-categories"
                  className="hover:text-emerald-600"
                >
                  Browse Active Categories
                </Link>
              </li>
            )}
          </ul>
        </div>

        {/* Contact & Social */}
        <div className="min-w-0 space-y-3">
          <h3 className="text-sm font-semibold text-foreground">Contact</h3>
          <ul className="space-y-1.5 text-xs text-muted-foreground">
            <li className="flex min-w-0 items-center gap-2">
              <Mail className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
              <span className="break-words [overflow-wrap:anywhere]">contact@cleanbangla.example</span>
            </li>
            <li className="flex items-center gap-2">
              <Phone className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
              <span>+880 1700-000000</span>
            </li>
          </ul>

          <div className="pt-1">
            <p className="mb-2 text-xs font-medium text-foreground">Follow Us</p>
            <div className="flex items-center gap-2">
              <a
                href="#social-x"
                aria-label="CleanBangla on X"
                title="X (Placeholder)"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition hover:border-emerald-600 hover:text-emerald-600"
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="h-3.5 w-3.5 fill-current"
                >
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
              <a
                href="#social-facebook"
                aria-label="CleanBangla on Facebook"
                title="Facebook (Placeholder)"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background text-xs font-bold text-muted-foreground transition hover:border-emerald-600 hover:text-emerald-600"
              >
                f
              </a>
              <a
                href="#social-linkedin"
                aria-label="CleanBangla on LinkedIn"
                title="LinkedIn (Placeholder)"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background text-xs font-bold text-muted-foreground transition hover:border-emerald-600 hover:text-emerald-600"
              >
                in
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-border py-4">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-muted-foreground sm:flex-row sm:px-6">
          <p>
            &copy; {new Date().getFullYear()} CleanBangla. Smart Waste
            Collection &amp; Recycling Platform.
          </p>
          <div className="flex items-center gap-4">
            <Link href="/privacy-policy" className="hover:text-emerald-600">
              Privacy Policy
            </Link>
            <Link
              href="/terms-and-conditions"
              className="hover:text-emerald-600"
            >
              Terms &amp; Conditions
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
