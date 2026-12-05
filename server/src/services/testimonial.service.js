import { and, desc, eq } from "drizzle-orm"

import { db } from "../config/db.js"
import { testimonials } from "../db/schema.js"

function notFound() {
  return Object.assign(new Error("Testimonial not found"), { status: 404, expected: true })
}

/** Matches one testimonial, only if this user wrote it. Anonymous ones match no one. */
const ownTestimonial = (userId, id) => and(eq(testimonials.id, id), eq(testimonials.userId, userId))

/** The 20 newest testimonials. */
export async function listTestimonials() {
  return db.select().from(testimonials).orderBy(desc(testimonials.createdAt)).limit(20)
}

export async function getTestimonial(id) {
  const [testimonial] = await db.select().from(testimonials).where(eq(testimonials.id, id))
  if (!testimonial) throw notFound()
  return testimonial
}

/** userId is null when the writer isn't signed in. */
export async function createTestimonial(userId, testimonial) {
  const [created] = await db
    .insert(testimonials)
    .values({ ...testimonial, userId })
    .returning()
  return created
}

export async function updateTestimonial(userId, id, changes) {
  const [updated] = await db
    .update(testimonials)
    .set(changes)
    .where(ownTestimonial(userId, id))
    .returning()
  if (!updated) throw notFound()
  return updated
}

export async function deleteTestimonial(userId, id) {
  const [deleted] = await db
    .delete(testimonials)
    .where(ownTestimonial(userId, id))
    .returning({ id: testimonials.id })
  if (!deleted) throw notFound()
}
