import type { ReactNode } from "react"
import { Brand } from "@/components/shared/brand"

/** Shared layout for all guest/auth screens: brand header, pitch panel, and form slot. */
export function AuthShell({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <main className="relative flex min-h-svh flex-col px-4 py-4 sm:px-8 sm:py-8">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between">
        <Brand />
        <span className="hidden text-xs font-medium text-muted-foreground sm:inline">
          Track budgets, spending, and categories
        </span>
      </header>
      <section className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-8 py-8 sm:gap-12 sm:py-12 lg:grid-cols-[1fr_27rem] lg:py-16">
        <div className="hidden max-w-xl lg:block">
          <p className="text-sm font-medium tracking-wide text-primary">A simpler way to stay in control</p>
          <h1 className="mt-4 text-5xl font-semibold leading-[1.08] tracking-tight text-foreground">
            Know where every peso goes.
          </h1>
          <p className="mt-5 max-w-lg text-base leading-7 text-muted-foreground">
            Budget Analyzer keeps your monthly budget, expenses, and categories in one calm place,
            so you always know what is left to spend.
          </p>
        </div>
        <div className="mx-auto w-full max-w-md">
          <div className="mb-6">
            <p className="text-sm font-medium text-primary">{eyebrow}</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
          </div>
          {children}
        </div>
      </section>
    </main>
  )
}
