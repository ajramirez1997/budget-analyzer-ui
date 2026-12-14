/**
 * Formats a date for display, e.g. "Jan 5, 2026".
 *
 * Plain `YYYY-MM-DD` values (printed receipt dates) format literally, so no
 * timezone can shift the day. Full UTC timestamps (like `uploaded_at`) convert
 * to the viewer's local date first. Returns the input unchanged when it is not
 * a real calendar date, so API values always render as-is rather than shifting.
 */
export function formatCalendarDate(value: string): string {
    if (typeof value !== 'string') {
        return String(value ?? '')
    }

    const formatter = new Intl.DateTimeFormat('en-PH', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    })

    // Full timestamp: convert to the viewer's local timezone.
    if (value.length > 10 || value.includes('T')) {
        const parsed = new Date(value)
        if (Number.isNaN(parsed.getTime())) {
            return value
        }
        return formatter.format(parsed)
    }

    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/)

    if (!match) {
        return value
    }

    const [, yearValue, monthValue, dayValue] = match
    const year = Number(yearValue)
    const month = Number(monthValue)
    const day = Number(dayValue)
    // Built from components (not parsed) so timezone offsets cannot shift the day.
    const date = new Date(year, month - 1, day)

    if (
        date.getFullYear() !== year ||
        date.getMonth() !== month - 1 ||
        date.getDate() !== day
    ) {
        return value
    }

    return formatter.format(date)
}

/**
 * Returns today's date as `YYYY-MM-DD` in the browser's local timezone — the
 * default value for the transaction date input.
 */
export function getLocalDateString(date = new Date()): string {
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')

    return `${date.getFullYear()}-${month}-${day}`
}

/**
 * Formats a monetary amount for display. The API sends money as decimal
 * strings ("123.45"), so strings are converted before formatting; non-finite
 * values fall back to 0 to keep the UI rendering.
 */
export function formatMoney(
    value: string | number,
    currency = 'PHP',
): string {
    const amount = typeof value === 'string' ? Number(value) : value

    return new Intl.NumberFormat('en-PH', {
        style: 'currency',
        currency,
    }).format(Number.isFinite(amount) ? amount : 0)
}

/**
 * Maps a budget utilization percentage to its status band: above 100% is
 * "exceeded" and 80–100% is "warning" (the same thresholds the API summary
 * uses), so the UI and backend agree on the color coding.
 */
export function getUtilizationStatus(
    utilization: number,
): 'normal' | 'warning' | 'exceeded' {
    if (utilization > 100) return 'exceeded'
    if (utilization >= 80) return 'warning'
    return 'normal'
}
