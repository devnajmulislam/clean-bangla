import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description:
    "Platform usage terms for CleanBangla waste collection and recycling services.",
};

export default function TermsAndConditionsPage() {
  return (
    <main className="flex-1 bg-background py-12 sm:py-16">
      <div className="mx-auto max-w-3xl rounded-2xl border border-border bg-card p-6 shadow-xs sm:p-10">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Terms &amp; Conditions
        </h1>
        <p className="mt-2 text-xs text-muted-foreground">
          CleanBangla Smart Waste Collection &amp; Recycling Platform
        </p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-muted-foreground">
          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">
              1. Account Responsibilities
            </h2>
            <p>
              Public registration creates Customer accounts only. Users are
              responsible for providing accurate contact and pickup address
              information and keeping their login credentials secure.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">
              2. Pickup Requests &amp; Pricing
            </h2>
            <p>
              Estimated fees shown during pickup submission are based on your
              estimated weight and the category rate at the time of submission.
              Final collection fees are calculated on the backend using actual
              weights recorded by the assigned operator and the saved unit price
              snapshot.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">
              3. Cancellations &amp; Payments
            </h2>
            <p>
              Customers may cancel a pickup request while its status is
              REQUESTED, APPROVED, or SCHEDULED. Once waste collection begins,
              requests cannot be cancelled and verified payments apply to the
              recorded collection.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">
              4. Prohibited Materials
            </h2>
            <p>
              Do not include hazardous, explosive, medical, or chemical waste in
              standard household pickup requests. Use authorized municipal
              disposal facilities for hazardous materials.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
