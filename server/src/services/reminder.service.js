import { and, asc, count, eq } from "drizzle-orm"

import { db } from "../config/db.js"
import { reminders } from "../db/schema.js"
import { cached, DAY, forgetReminders, keys } from "../lib/cache.js"
import {
  cancelEmails,
  pendingEmails,
  rescheduleReminderEmails,
  scheduleReminderEmails,
} from "./email.service.js"
import { getCard } from "./warranty-card.service.js"

function expected(status, message) {
  return Object.assign(new Error(message), { status, expected: true })
}

function notFound() {
  return expected(404, "Reminder not found")
}

// Only used in the (dormant) Pro emails. There is no limit on reminders.
export const PRO_PER_MONTH = 5

/**
 * A reminder needs at least a day's notice: never today or before.
 * The app asks for the day after tomorrow in the user's own time zone. The server's
 * "today" is UTC, which can be a day off from theirs, so here tomorrow (UTC) is the
 * earliest: it never refuses a date the app allowed, and always refuses the past and today.
 */
function checkDue(due) {
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  if (due < tomorrow) {
    throw expected(400, "Pick a date at least a day ahead")
  }
}

/** The "warranty ends" reminders follow their thing's date: only the thing changes or removes them. */
async function checkNotWarranty(userId, id) {
  if ((await getReminder(userId, id)).kind === "warranty") {
    throw expected(409, "This one follows the warranty date. Change the date on the thing instead.")
  }
}

/** Matches one reminder, only if it belongs to this user. */
const ownReminder = (userId, id) => and(eq(reminders.id, id), eq(reminders.userId, userId))

/** One page of reminders, soonest first; optionally only done / not done, or for one thing. Cached for a day. */
export function listReminders(userId, query) {
  return cached(keys.reminders(userId), DAY, () => loadReminders(userId, query), JSON.stringify(query))
}

async function loadReminders(userId, { done, warrantyCardId, limit, offset }) {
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

/** The user's own reminders are "service"; "warranty" ones are made by the server with each thing. No limit. */
export async function createReminder(userId, reminder) {
  checkDue(reminder.due)
  if (reminder.warrantyCardId) await getCard(userId, reminder.warrantyCardId)
  const [created] = await db
    .insert(reminders)
    .values({ userId, warrantyCardId: reminder.warrantyCardId ?? null, title: reminder.title, kind: "service", due: reminder.due })
    .returning()
  await scheduleReminderEmails(created.id)
  await forgetReminders(userId)
  return created
}

/** Its emails follow what the reminder says and when, and whether it's still open. */
const changesEmails = (changes) =>
  ["title", "due", "done", "paused"].some((field) => field in changes)

export async function updateReminder(userId, id, changes) {
  if (changes.due) checkDue(changes.due)
  // Open (paused or not) or done, never done and paused: finishing one un-pauses it, and a
  // finished one can't be paused until it's undone.
  if (changes.done === true) changes.paused = false
  if (changes.paused === true && changes.done === undefined) {
    if ((await getReminder(userId, id)).done) {
      throw expected(409, "Undo this reminder before pausing it")
    }
  }
  if (changes.warrantyCardId) await getCard(userId, changes.warrantyCardId)
  if ("title" in changes || "due" in changes || "warrantyCardId" in changes) await checkNotWarranty(userId, id)

  const [updated] = await db
    .update(reminders)
    .set(changes)
    .where(ownReminder(userId, id))
    .returning()
  if (!updated) throw notFound()
  if (changesEmails(changes)) await rescheduleReminderEmails(id)
  await forgetReminders(userId)
  return updated
}

export async function deleteReminder(userId, id) {
  await checkNotWarranty(userId, id)
  // Its email rows go with it, so read which are still to be sent first.
  const pending = await pendingEmails(ownReminder(userId, id))
  const [deleted] = await db
    .delete(reminders)
    .where(ownReminder(userId, id))
    .returning({ id: reminders.id })
  if (!deleted) throw notFound()
  await cancelEmails(pending)
  await forgetReminders(userId)
}
