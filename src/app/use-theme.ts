import { useContext } from "react"
import { ThemeContext } from "@/app/theme-context"

/**
 * Access the current theme (`light`/`dark`/`system`), the resolved theme, and
 * a setter that persists the choice. Must be used inside `ThemeProvider`.
 */
export function useTheme() {
  const context = useContext(ThemeContext)

  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider")
  }

  return context
}
