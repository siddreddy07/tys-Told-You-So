import { eq } from "drizzle-orm"

import { db } from "../config/db.js"
import { AVATAR_COLORS, profiles } from "../db/schema.js"

/** The user's profile. Created on first call with a random avatar colour, which then never changes. */
export async function getOrCreateProfile(userId) {
  const avatarColor = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)]
  const [created] = await db
    .insert(profiles)
    .values({ userId, avatarColor })
    .onConflictDoNothing()
    .returning()
  if (created) return created

  const [existing] = await db.select().from(profiles).where(eq(profiles.userId, userId))
  return existing
}

/** The user as the app sees it: Neon Auth's user plus our profile fields. */
export async function withProfile(user) {
  const { avatarColor } = await getOrCreateProfile(user.id)
  return { ...user, avatarColor }
}
