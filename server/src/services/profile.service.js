import { eq } from "drizzle-orm"

import { db } from "../config/db.js"
import { DEFAULT_CURRENCY } from "../lib/currency.js"
import { AVATAR_COLORS, profiles } from "../db/schema.js"
import { cached, DAY, forgetMe, keys } from "../lib/cache.js"
import { getPlan } from "./subscription.service.js"

/** The user's profile. Created on first call with a random avatar colour, which then never changes. */
export async function getOrCreateProfile(userId) {
  const avatarColor = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)]
  const [created] = await db
    .insert(profiles)
    // Always a plain "user" at sign-up, whatever the request said. Admins are set in the database.
    .values({ userId, avatarColor, userType: "user" })
    .onConflictDoNothing()
    .returning()
  if (created) return created

  const [existing] = await db.select().from(profiles).where(eq(profiles.userId, userId))
  return existing
}

/**
 * The user as the app sees it: Neon Auth's user plus our profile fields (currency is null
 * until picked) and their plan (isPro, proUntil, proCancelled), worked out from their subscription.
 */
export async function withProfile(user) {
  // The database part is cached for a day (cleared when the profile or plan changes). The
  // user itself (name, email) comes from the session, fresh every time.
  const mine = await cached(keys.me(user.id), DAY, () => loadMine(user.id))
  return { ...user, ...mine }
}

async function loadMine(userId) {
  const [{ avatarColor, currency, userType }, plan] = await Promise.all([
    getOrCreateProfile(userId),
    getPlan(userId),
  ])
  return { avatarColor, currency, userType, ...plan }
}

/** Changes what the user can change in their profile: for now, their currency. */
export async function updateProfile(userId, changes) {
  await getOrCreateProfile(userId)
  await db.update(profiles).set(changes).where(eq(profiles.userId, userId))
  await forgetMe(userId)
}

/** The currency for a new price or cost: the one sent, else the user's own, else INR. */
export async function currencyFor(userId, sent) {
  if (sent) return sent
  const { currency } = await getOrCreateProfile(userId)
  return currency ?? DEFAULT_CURRENCY
}
