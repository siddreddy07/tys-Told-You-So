const DAY = 24 * 60 * 60 * 1000

/** Whole days from today until a YYYY-MM-DD date (negative if it has passed). */
export function daysUntil(date: string) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Math.round(
    (new Date(`${date}T00:00:00`).getTime() - today.getTime()) / DAY
  )
}

/** Today as YYYY-MM-DD, in the user's own timezone. */
export function todayISO() {
  return toISO(new Date())
}

/** A Date as YYYY-MM-DD, in the user's own timezone. */
export function toISO(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

/** A YYYY-MM-DD string as a local Date. */
export function fromISO(date: string) {
  return new Date(`${date}T00:00:00`)
}

/** A YYYY-MM-DD date moved forward by some months. */
export function addMonths(date: string, months: number) {
  const [y, m, d] = date.split("-").map(Number)
  const result = new Date(y, m - 1 + months, d)
  return `${result.getFullYear()}-${String(result.getMonth() + 1).padStart(2, "0")}-${String(result.getDate()).padStart(2, "0")}`
}

/** A YYYY-MM-DD date moved forward by some days. */
export function addDays(date: string, days: number) {
  const d = fromISO(date)
  d.setDate(d.getDate() + days)
  return toISO(d)
}

/** "16 Dec 2026" */
export function formatDate(date: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

/** "today", "tomorrow", "in 12 days", "3 days ago" */
export function relativeDays(date: string) {
  const days = daysUntil(date)
  if (days === 0) return "today"
  if (days === 1) return "tomorrow"
  if (days === -1) return "yesterday"
  return days > 0 ? `in ${days} days` : `${-days} days ago`
}

export type WarrantyStatus = "active" | "soon" | "expired" | "unknown"

/** Ending soon means within the next 30 days. */
export function warrantyStatus(warrantyEnds?: string): WarrantyStatus {
  if (!warrantyEnds) return "unknown"
  const days = daysUntil(warrantyEnds)
  if (days < 0) return "expired"
  if (days <= 30) return "soon"
  return "active"
}
