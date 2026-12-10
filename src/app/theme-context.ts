import { createContext } from "react"

/** The user-selectable theme; "system" follows the OS color scheme. */
export type Theme = "light" | "dark" | "system"

type ThemeContextValue = {
  theme: Theme
  resolvedTheme: Exclude<Theme, "system">
  setTheme: (theme: Theme) => void
}

/** Holds the theme state; undefined until a `ThemeProvider` mounts. */
export const ThemeContext = createContext<ThemeContextValue | undefined>(undefined)
