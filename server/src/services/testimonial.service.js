import { count, desc, eq } from "drizzle-orm"

import { db } from "../config/db.js"
import { testimonials } from "../db/schema.js"
import { getOrCreateProfile } from "./profile.service.js"

/** How many the marquee starts with. */
const SHOWN = 20

/** The newest few as everyone sees them (who wrote them is not included), and how many there are. */
export async function listTestimonials() {
  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        id: testimonials.id,
        name: testimonials.name,
        avatarColor: testimonials.avatarColor,
        description: testimonials.description,
        createdAt: testimonials.createdAt,
      })
      .from(testimonials)
      .orderBy(desc(testimonials.createdAt))
      .limit(SHOWN),
    db.select({ total: count() }).from(testimonials),
  ])
  return { testimonials: rows, total }
}

/** The signed-in person's own testimonial, or null if they haven't left one. */
export async function myTestimonial(userId) {
  const [mine] = await db.select().from(testimonials).where(eq(testimonials.userId, userId))
  return mine ?? null
}

/**
 * One per person, and it can't be changed or removed afterwards. The name shown is their
 * first name and the colour is their avatar colour, so there's nothing else to fill in.
 */
export async function createTestimonial(user, description) {
  const { avatarColor } = await getOrCreateProfile(user.id)
  const name = (user.name ?? "").trim().split(/\s+/)[0].slice(0, 30) || "Someone"
  try {
    const [created] = await db
      .insert(testimonials)
      .values({ userId: user.id, name, avatarColor, description })
      .returning()
    return created
  } catch (error) {
    // The database allows one per person (a unique user_id).
    if ((error.cause?.code ?? error.code) === "23505") {
      throw Object.assign(new Error("You’ve already left a note. Thank you!"), { status: 409, expected: true })
    }
    throw error
  }
}
