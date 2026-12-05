import { eq, sql } from "drizzle-orm"

import { db } from "../config/db.js"
import { subscriptions } from "../db/schema.js"

const s = subscriptions

/**
 * Is this subscription Pro right now? The one rule, as SQL, so a query joining
 * subscriptions can use it too (null when there's no row; wrap in coalesce).
 * - active: Pro. If its paid-until date passed more than 3 days ago (no renewal came), not any more.
 * - past_due (a charge failed): Pro for 3 days' grace.
 * - cancelled: Pro until the end of what they paid for.
 * - created (checkout not paid) or expired: not Pro.
 */
export const isProSql = sql`(
  (${s.status} = 'active' and (${s.currentPeriodEnd} is null or ${s.currentPeriodEnd} > now() - interval '3 days'))
  or (${s.status} = 'past_due' and ${s.pastDueSince} > now() - interval '3 days')
  or (${s.status} = 'cancelled' and ${s.currentPeriodEnd} > now())
)`

/** The user's plan: Pro or not, and until when (null for Free, or for comp with no end). */
export async function getPlan(userId) {
  const [row] = await db
    .select({ isPro: sql`coalesce(${isProSql}, false)`.mapWith(Boolean), proUntil: s.currentPeriodEnd })
    .from(s)
    .where(eq(s.userId, userId))
  return row?.isPro ? row : { isPro: false, proUntil: null }
}
