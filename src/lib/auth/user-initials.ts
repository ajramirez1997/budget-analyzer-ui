type UserIdentity = {
  name?: unknown
  email?: unknown
}

/**
 * Derives a friendly display name for the account menu: the user's name when
 * present, otherwise the email local part with separators turned into
 * title-cased words ("alex.morgan" → "Alex Morgan"), else "Account".
 */
export function displayNameForUser(user: UserIdentity): string {
  if (typeof user.name === "string" && user.name.trim()) {
    return user.name.trim()
  }

  if (typeof user.email !== "string") {
    return "Account"
  }

  const words = user.email
    .split("@", 1)[0]
    ?.split(/[._-]+/)
    .filter(Boolean) ?? []

  if (words.length === 0) {
    return "Account"
  }

  return words
    .map((word) => `${word.charAt(0).toLocaleUpperCase()}${word.slice(1)}`)
    .join(" ")
}

/**
 * Returns up to two uppercase initials for an avatar, or "A" when no usable
 * name is available.
 */
export function initialsFromName(name: string | null | undefined): string {
  const safeName = typeof name === "string" ? name.trim() : ""
  const initials = safeName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toLocaleUpperCase())
    .join("")

  return initials || "A"
}
