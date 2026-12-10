import { Component, type ReactNode } from "react"

/**
 * Catches render and lazy-load errors from its children — for example a
 * code-split chart chunk that failed to fetch — and renders the fallback
 * instead of letting the error crash the whole page. Remounting (via a
 * changed `key`) clears the error and retries.
 */
export class ErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  render() {
    return this.state.hasError ? this.props.fallback : this.props.children
  }
}
