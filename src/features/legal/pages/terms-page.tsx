import { Card, CardContent } from "@/components/ui/card"

const LAST_UPDATED = "December 14, 2026"

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-2">
      <h2 className="text-base font-semibold tracking-tight">{title}</h2>
      <div className="grid gap-2 text-sm leading-relaxed text-muted-foreground">{children}</div>
    </section>
  )
}

/** Terms of Service for Budget Planner Analyzer. Public, no login required. */
export function TermsPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <Card>
        <CardContent className="grid gap-6 px-5 py-6 sm:px-6">
          <div className="grid gap-1">
            <h1 className="text-3xl font-semibold tracking-tight">Terms of Service</h1>
            <p className="text-sm text-muted-foreground">
              Budget Planner Analyzer · Last updated: {LAST_UPDATED}
            </p>
          </div>

          <div className="grid gap-6">
            <Section title="1. Agreement">
              <p>
                By creating an account you agree to these terms. You must be at least 18 years
                old. The service is a personal expense-tracking tool operated independently —
                contact applicationmailer0@gmail.com for any question about these terms.
              </p>
            </Section>

            <Section title="2. What the service does">
              <p>
                Budget Planner Analyzer lets you record expenses against budgets you define,
                scan receipts to pre-fill expense details, automate recurring expenses, and view
                reports about your own spending. It is a bookkeeping tool for your own records.
              </p>
            </Section>

            <Section title="3. AI-extracted data — verify before confirming">
              <p>
                Receipt scanning uses artificial intelligence to read merchant names, dates,
                amounts, and line items from the files you upload. AI extraction can misread
                crumpled, low-light, or unusual receipts. Every extracted value is a{" "}
                <span className="font-medium text-foreground">suggestion</span>: nothing is
                recorded as an expense until you review and confirm it, and{" "}
                <span className="font-medium text-foreground">
                  you are responsible for verifying that confirmed expenses are accurate
                </span>
                . The service may also generate AI-written spending insights from your aggregate
                statistics — these are observations, not financial advice.
              </p>
            </Section>

            <Section title="4. Not financial advice">
              <p>
                Nothing in the service — reports, insights, price comparisons, or suggestions —
                is financial, tax, or investment advice. Budgets, limits, and categories are your
                own planning choices; the service only records and displays what you enter.
              </p>
            </Section>

            <Section title="5. Your account and responsibilities">
              <p>
                Keep your password confidential — you are responsible for activity under your
                account. Provide accurate registration details and use the service only for
                lawful personal expense tracking. Uploads are limited in size and monthly volume;
                do not use the service to store unlawful content or abuse the scanning quota.
              </p>
            </Section>

            <Section title="6. Deleting your account">
              <p>
                You can delete your account from Settings at any time. Deletion locks your
                account immediately and permanently removes access; your data is retained for 60
                days in case you ask an administrator to restore it, then permanently erased. If
                you register again with the same email during that window, you start fresh —
                your old data is not merged.
              </p>
            </Section>

            <Section title="7. Community prices">
              <p>
                Unless you turn it off in Settings, the item prices you record contribute
                anonymously to price suggestions for other shoppers. Shared data never includes
                your name, email, budgets, notes, or anything that identifies you.
              </p>
            </Section>

            <Section title="8. Availability and changes">
              <p>
                The service is provided as is, without warranties of any kind. We may change or
                discontinue features; material changes to these terms will be reflected in the
                "last updated" date above. You can stop using the service and delete your account
                at any time.
              </p>
            </Section>

            <Section title="9. Limitation of liability">
              <p>
                To the maximum extent permitted by law, the operator is not liable for indirect,
                incidental, or consequential damages, or for any loss arising from AI
                misreads you confirmed without verifying, from data loss after the 60-day
                deletion window, or from decisions you make based on reports or insights the
                service displays.
              </p>
            </Section>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
