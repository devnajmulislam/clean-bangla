import Link from "next/link";
import { Leaf } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-border bg-muted/30">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div className="space-y-3">
          <Link
            href="/"
            className="flex items-center gap-2 font-bold tracking-tight text-foreground"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
              <Leaf className="h-4 w-4" />
            </span>
            <span className="text-lg">CleanBangla</span>
          </Link>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Smart Waste Collection &amp; Recycling Platform connecting
            households with verified collection operators and transparent
            recycling workflows.
          </p>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-foreground">Platform</h3>
          <ul className="space-y-1.5 text-xs text-muted-foreground">
            <li>
              <Link href="/" className="hover:text-emerald-600">
                Home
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
          </ul>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-foreground">Account</h3>
          <ul className="space-y-1.5 text-xs text-muted-foreground">
            <li>
              <Link href="/login" className="hover:text-emerald-600">
                Login
              </Link>
            </li>
            <li>
              <Link href="/register" className="hover:text-emerald-600">
                Register as Customer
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

        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-foreground">
            Responsible Disposal
          </h3>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Separate recyclables from general waste before pickup. For
            hazardous or medical waste, always use authorized municipal disposal
            channels.
          </p>
        </div>
      </div>

      <div className="border-t border-border py-4 text-center text-xs text-muted-foreground">
        &copy; {new Date().getFullYear()} CleanBangla. Smart Waste Collection
        &amp; Recycling Platform.
      </div>
    </footer>
  );
}
