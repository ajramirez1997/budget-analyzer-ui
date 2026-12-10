import { createElement, useEffect, useState } from "react"
import type { LucideIcon } from "lucide-react"
import { Tag } from "lucide-react"
import { cn } from "@/lib/utils"
import { getCategoryIcon } from "@/components/shared/category-icon-registry"

/** Converts any casing/spacing ("ShoppingBasket", "shopping_basket") to the registry's kebab-case keys. */
function normalizeIconName(name: string): string {
  return name
    .trim()
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/[\s_]+/g, "-")
    .toLowerCase()
}

type FallbackModule = typeof import("@/components/shared/category-icon-fallback")

let fallbackPromise: Promise<FallbackModule> | null = null

/** Lazily imports the full icon set once, so the main bundle stays small. */
function loadFallbackModule(): Promise<FallbackModule> {
  if (!fallbackPromise) {
    fallbackPromise = import("@/components/shared/category-icon-fallback")
  }

  return fallbackPromise
}

/**
 * Renders the two-tier category icon: curated registry first, then the
 * lazy-loaded fallback set, then a Tag placeholder.
 */
export function CategoryIcon({
  name,
  className,
  style,
}: {
  name: string
  className?: string
  style?: React.CSSProperties
}) {
  const normalizedName = normalizeIconName(name)
  const curatedIcon = getCategoryIcon(normalizedName)
  const [fallbackIcon, setFallbackIcon] = useState<LucideIcon | null>(null)

  // Skip the async fallback entirely when the curated registry already has the icon.
  useEffect(() => {
    if (curatedIcon) {
      return
    }

    let active = true

    void loadFallbackModule().then((module) => {
      const icon = module.getFallbackCategoryIcon(normalizedName)

      if (active && icon) {
        setFallbackIcon(icon)
      }
    })

    return () => {
      active = false
    }
  }, [curatedIcon, normalizedName])

  const Icon = curatedIcon ?? fallbackIcon ?? Tag

  // `createElement` keeps the resolved icon a stable component reference instead
  // of creating a new component type on every render.
  return createElement(Icon, {
    className: cn(className),
    style,
    "aria-hidden": true,
  })
}
