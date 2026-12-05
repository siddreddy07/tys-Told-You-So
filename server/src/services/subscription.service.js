import { eq, sql } from "drizzle-orm"

import { db } from "../config/db.js"
import { subscriptions } from "../db/schema.js"

const s = subscriptions

/**
 * Is this subscription Pro right now? The one rule, as SQL, so a query joining
 * subscriptions can use it too (null when there's no row; wrap in coalesce).
 * - active: Pro. Up to 3 days past the billing date too, because Indian card and UPI
 *   renewals can take up to 48 hours (comp with no end date: always).
 * - past_due: Pro. A renewal failed and Dodo's grace period is still open.
 * - cancelled: Pro until the end of the month they paid for.
 * - pending, on_hold, paused, failed, expired: not Pro.
 */
export const isProSql = sql`(
  (${s.status} = 'active' and (${s.currentPeriodEnd} is null or ${s.currentPeriodEnd} > now() - interval '3 days'))
  or ${s.status} = 'past_due'
  or (${s.status} = 'cancelled' and ${s.currentPeriodEnd} > now())
)`

/**
 * The user's plan: Pro or not, until when (null for Free, or for comp with no end), and
 * whether it stops at that date instead of renewing (proCancelled).
 */
export async function getPlan(userId) {
  const [row] = await db
    .select({
      isPro: sql`coalesce(${isProSql}, false)`.mapWith(Boolean),
      proUntil: s.currentPeriodEnd,
      proCancelled: sql`${s.cancelAtPeriodEnd} or ${s.status} = 'cancelled'`.mapWith(Boolean),
    })
    .from(s)
    .where(eq(s.userId, userId))
  return row?.isPro ? row : { isPro: false, proUntil: null, proCancelled: false }
}
