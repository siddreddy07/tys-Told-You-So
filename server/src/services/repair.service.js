import { and, count, desc, eq } from "drizzle-orm"

import { db } from "../config/db.js"
import { repairs } from "../db/schema.js"
import { currencyFor } from "./profile.service.js"
import { getCard } from "./warranty-card.service.js"

function notFound() {
  return Object.assign(new Error("Repair not found"), { status: 404, expected: true })
}

/** Matches one repair, only if it belongs to this user. */
const ownRepair = (userId, id) => and(eq(repairs.id, id), eq(repairs.userId, userId))

/** One page of repairs and services, latest first; optionally for one thing. */
export async function listRepairs(userId, { warrantyCardId, limit, offset }) {
  const where = and(
    eq(repairs.userId, userId),
    warrantyCardId ? eq(repairs.warrantyCardId, warrantyCardId) : undefined
  )
  const [rows, [{ total }]] = await Promise.all([
    db
      .select()
      .from(repairs)
      .where(where)
      .orderBy(desc(repairs.createdAt))
      .limit(limit)
      .offset(offset),
    db.select({ total: count() }).from(repairs).where(where),
  ])
  return { repairs: rows, total }
}

export async function getRepair(userId, id) {
  const [repair] = await db.select().from(repairs).where(ownRepair(userId, id))
  if (!repair) throw notFound()
  return repair
}

/** A repair always belongs to one of the user's things. */
export async function createRepair(userId, repair) {
  await getCard(userId, repair.warrantyCardId)
  const [created] = await db
    .insert(repairs)
    .values({ ...repair, userId, currency: await currencyFor(userId, repair.currency) })
    .returning()
  return created
}

export async function updateRepair(userId, id, changes) {
  if (changes.warrantyCardId) await getCard(userId, changes.warrantyCardId)
  const [updated] = await db
    .update(repairs)
    .set(changes)
    .where(ownRepair(userId, id))
    .returning()
  if (!updated) throw notFound()
  return updated
}

export async function deleteRepair(userId, id) {
  const [deleted] = await db
    .delete(repairs)
    .where(ownRepair(userId, id))
    .returning({ id: repairs.id })
  if (!deleted) throw notFound()
}
