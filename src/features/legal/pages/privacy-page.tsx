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

/** Privacy Policy for Budget Planner Analyzer. Public, no login required. */
export function PrivacyPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <Card>
        <CardContent className="grid gap-6 px-5 py-6 sm:px-6">
          <div className="grid gap-1">
            <h1 className="text-3xl font-semibold tracking-tight">Privacy Policy</h1>
            <p className="text-sm text-muted-foreground">
              Budget Planner Analyzer · Last updated: {LAST_UPDATED}
            </p>
          </div>

          <div className="grid gap-6">
            <Section title="1. Who we are">
              <p>
                Budget Planner Analyzer is a personal expense-tracking service operated
                independently. For any privacy request, question, or complaint, contact us at{" "}
                <a
                  href="mailto:applicationmailer0@gmail.com"
                  className="font-medium text-foreground underline-offset-2 hover:underline"
                >
                  applicationmailer0@gmail.com
                </a>
                .
              </p>
            </Section>

            <Section title="2. What we collect">
              <p>
                Account data: your name, email address, and a securely hashed password (we never
                store your actual password). Financial data: the budgets, expense transactions,
                item names, quantities, unit prices, merchants, and notes you enter or confirm.
                Receipt files: the images or PDFs you upload for scanning. Technical data: session
                cookies required to keep you signed in, and email-verification tokens.
              </p>
              <p>
                We do not collect payment card details, income information, or any advertising or
                tracking data. We use no analytics or advertising cookies — only the strictly
                necessary session and security cookies described above.
              </p>
            </Section>

            <Section title="3. AI processing of your receipts">
              <p>
                When you upload a receipt, the file and its extracted text are sent to an external
                AI provider — Google Gemini and, if the primary provider fails, OpenRouter — solely
                to read the receipt and structure its contents (merchant, date, amount, line
                items). These providers process your receipt only to fulfill that request; we do
                not use them for advertising, and no other financial data is included in those
                requests.
              </p>
              <p>
                AI-extracted values are suggestions only. Nothing is recorded as an expense until
                you review and confirm it.
              </p>
            </Section>

            <Section title="4. Anonymous community prices">
              <p>
                By default, the item prices you record contribute — completely anonymously — to
                price suggestions shown to other shoppers who use the same merchants. Only the item
                name, price, merchant name, and month are ever shared; nothing is linked to you or
                your account, and suggestions require at least two separate purchases.
              </p>
              <p>
                You can stop contributing at any time with the "Price sharing" toggle in Settings.
                Turning it off removes your purchases from all community statistics immediately.
              </p>
            </Section>

            <Section title="5. Where your data is stored and processed">
              <p>
                Your data is stored on our application server and database. Receipt files are
                stored in the configured file storage. Emails (verification and password reset)
                are delivered through an email service provider. AI processing happens through the
                external providers described in section 3.
              </p>
            </Section>

            <Section title="6. How long we keep it">
              <p>
                Your data is kept while your account is active. When you delete your account, it
                is locked immediately and scheduled for permanent removal after 60 days — you can
                ask an administrator to restore it within that window, after which everything is
                gone for good. Archived budgets are removed after 30 days. Deleting a receipt
                deletes its stored file.
              </p>
            </Section>

            <Section title="7. Your rights">
              <p>
                You can view, correct, and export your expense data (CSV export) and delete
                individual receipts or your whole account at any time from within the app. You can
                also opt out of anonymous price sharing. For anything else — including restoration
                of a recently deleted account — email us at the address above.
              </p>
            </Section>

            <Section title="8. Data privacy">
              <p>
                We process personal data under the Philippines' Data Privacy Act (RA 10173) and
                handle it according to its principles of transparency, legitimate purpose, and
                proportionality. You may lodge a complaint with the National Privacy Commission if
                you believe your rights have been violated.
              </p>
            </Section>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
