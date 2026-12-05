import { and, asc, count, eq } from "drizzle-orm"

import { db } from "../config/db.js"
import { reminders } from "../db/schema.js"
import { getCard } from "./warranty-card.service.js"

function notFound() {
  return Object.assign(new Error("Reminder not found"), { status: 404, expected: true })
}

/** Matches one reminder, only if it belongs to this user. */
const ownReminder = (userId, id) => and(eq(reminders.id, id), eq(reminders.userId, userId))

/** One page of reminders, soonest first; optionally only done / not done, or for one thing. */
export async function listReminders(userId, { done, warrantyCardId, limit, offset }) {
  const where = and(
    eq(reminders.userId, userId),
    done === undefined ? undefined : eq(reminders.done, done),
    warrantyCardId ? eq(reminders.warrantyCardId, warrantyCardId) : undefined
  )
  const [rows, [{ total }]] = await Promise.all([
    db
      .select()
      .from(reminders)
      .where(where)
      .orderBy(asc(reminders.due), asc(reminders.createdAt))
      .limit(limit)
      .offset(offset),
    db.select({ total: count() }).from(reminders).where(where),
  ])
  return { reminders: rows, total }
}

export async function getReminder(userId, id) {
  const [reminder] = await db.select().from(reminders).where(ownReminder(userId, id))
  if (!reminder) throw notFound()
  return reminder
}

/** The user's own reminders are "service"; "warranty" ones are made by the server with each thing. */
export async function createReminder(userId, reminder) {
  if (reminder.warrantyCardId) await getCard(userId, reminder.warrantyCardId)
  const [created] = await db
    .insert(reminders)
    .values({ ...reminder, userId, kind: "service" })
    .returning()
  return created
}

export async function updateReminder(userId, id, changes) {
  if (changes.warrantyCardId) await getCard(userId, changes.warrantyCardId)
  const [updated] = await db
    .update(reminders)
    .set(changes)
    .where(ownReminder(userId, id))
    .returning()
  if (!updated) throw notFound()
  return updated
}

export async function deleteReminder(userId, id) {
  const [deleted] = await db
    .delete(reminders)
    .where(ownReminder(userId, id))
    .returning({ id: reminders.id })
  if (!deleted) throw notFound()
}
