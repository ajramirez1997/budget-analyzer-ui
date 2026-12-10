import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useState,
  type ReactNode,
} from "react"
import { ThemeContext, type Theme } from "@/app/theme-context"

const storageKey = "react-rust-theme"

/** Reads the persisted theme preference, defaulting to "system". */
function getStoredTheme(): Theme {
  const storedTheme = window.localStorage.getItem(storageKey)
  return storedTheme === "light" || storedTheme === "dark" ? storedTheme : "system"
}

/** Reads the OS-level color scheme preference. */
function getSystemTheme(): Exclude<Theme, "system"> {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
}

/**
 * Provides the theme context: persists the user's choice to localStorage,
 * tracks the OS color scheme live, and toggles the `dark` class on `<html>`.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(getStoredTheme)
  const [systemTheme, setSystemTheme] = useState<Exclude<Theme, "system">>(getSystemTheme)

  // Persisting before the state update keeps the choice across reloads.
  const setTheme = useCallback((nextTheme: Theme) => {
    window.localStorage.setItem(storageKey, nextTheme)
    setThemeState(nextTheme)
  }, [])

  // Track OS preference changes while the user is on "system".
  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)")
    const handleChange = (event: MediaQueryListEvent) => {
      setSystemTheme(event.matches ? "dark" : "light")
    }

    mediaQuery.addEventListener("change", handleChange)
    return () => mediaQuery.removeEventListener("change", handleChange)
  }, [])

  const resolvedTheme = theme === "system" ? systemTheme : theme

  // Layout effect avoids a flash of the wrong theme before first paint.
  useLayoutEffect(() => {
    const root = window.document.documentElement
    root.classList.toggle("dark", resolvedTheme === "dark")
    root.style.colorScheme = resolvedTheme
  }, [resolvedTheme])

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}
