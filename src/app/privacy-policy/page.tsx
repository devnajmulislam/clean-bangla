import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How CleanBangla handles account, pickup request, and payment information.",
};

export default function PrivacyPolicyPage() {
  return (
    <main className="flex-1 bg-background py-12 sm:py-16">
      <div className="mx-auto max-w-3xl rounded-2xl border border-border bg-card p-6 shadow-xs sm:p-10">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Privacy Policy
        </h1>
        <p className="mt-2 text-xs text-muted-foreground">
          CleanBangla Smart Waste Collection &amp; Recycling Platform
        </p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-muted-foreground">
          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">
              1. Information We Collect
            </h2>
            <p>
              When you register or request a waste pickup on CleanBangla, we
              collect your name, email address, phone number, pickup address,
              selected waste categories, and estimated or collected weights
              needed to fulfill your collection request.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">
              2. How Information Is Used
            </h2>
            <p>
              Account and request details are used strictly to authenticate your
              session, assign collection operators, calculate fees, verify
              payments, record recycling outcomes, and send in-app status
              notifications.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">
              3. Access Controls &amp; Payments
            </h2>
            <p>
              Customer records are isolated by role-based access controls.
              Online payments are processed through an external payment gateway
              and verified server-side; CleanBangla does not store raw card
              numbers or banking passwords.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">
              4. AI Waste Assistant
            </h2>
            <p>
              Messages sent to the AI Waste Assistant are used only to generate
              recycling and platform guidance for your current session. The
              assistant does not access your private account or payment records.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
