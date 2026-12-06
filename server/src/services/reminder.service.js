import { and, asc, count, eq, gte, ne, sql } from "drizzle-orm"

import { db } from "../config/db.js"
import { reminders } from "../db/schema.js"
import { cached, DAY, forgetReminders, keys } from "../lib/cache.js"
import {
  cancelEmails,
  pendingEmails,
  rescheduleReminderEmails,
  scheduleReminderEmails,
} from "./email.service.js"
import { getPlan } from "./subscription.service.js"
import { getCard } from "./warranty-card.service.js"

function expected(status, message) {
  return Object.assign(new Error(message), { status, expected: true })
}

function notFound() {
  return expected(404, "Reminder not found")
}

// Free: one of their own reminders at a time. Pro: this many new ones each month.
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

/** The user's own (service) reminders; the "warranty ends" ones don't count towards limits. */
const ownService = (userId) => and(eq(reminders.userId, userId), eq(reminders.kind, "service"))

const LIMIT_REACHED = {
  free: "Free plan: one reminder at a time. Mark it done to add another.",
  pro: `Pro has ${PRO_PER_MONTH} new reminders a month. More next month.`,
}

/**
 * Holds this user's lock until the end of the transaction, so two saves at the same
 * moment take turns: the second one counts only after the first is saved.
 */
const lockUser = (userId) =>
  db.execute(sql`select pg_advisory_xact_lock(hashtextextended(${userId}, 0))`)

/**
 * True while the user may have one more: Free has no other open one of their own,
 * Pro made fewer than 5 this month. Checked inside the same statement that saves.
 */
function underLimit(userId, isPro, { reopening } = {}) {
  const counted = db
    .select({ n: count() })
    .from(reminders)
    .where(
      and(
        ownService(userId),
        isPro
          ? gte(reminders.createdAt, sql`date_trunc('month', now())`)
          : and(eq(reminders.done, false), reopening ? ne(reminders.id, reopening) : undefined)
      )
    )
  return sql`(${counted}) < ${isPro ? PRO_PER_MONTH : 1}`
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

/** The user's own reminders are "service"; "warranty" ones are made by the server with each thing. */
export async function createReminder(userId, reminder) {
  checkDue(reminder.due)
  if (reminder.warrantyCardId) await getCard(userId, reminder.warrantyCardId)
  const { isPro } = await getPlan(userId)
  // One transaction: wait for the lock, then save only if still under the limit.
  const [, { rows }] = await db.batch([
    lockUser(userId),
    db.execute(sql`
      insert into ${reminders} (user_id, warranty_card_id, title, kind, due)
      select ${userId}::uuid, ${reminder.warrantyCardId ?? null}::uuid, ${reminder.title}, 'service', ${reminder.due}::date
      where ${underLimit(userId, isPro)}
      returning id`),
  ])
  if (rows.length === 0) throw expected(409, isPro ? LIMIT_REACHED.pro : LIMIT_REACHED.free)
  await scheduleReminderEmails(rows[0].id)
  await forgetReminders(userId)
  return getReminder(userId, rows[0].id)
}

/** Its emails follow what the reminder says and when, and whether it's still open. */
const changesEmails = (changes) =>
  ["title", "due", "done", "paused"].some((field) => field in changes)

export async function updateReminder(userId, id, changes) {
  if (changes.due) checkDue(changes.due)
  if (changes.warrantyCardId) await getCard(userId, changes.warrantyCardId)

  // Undoing "done" on one of their own makes it open again, which counts on Free.
  if (changes.done === false) {
    const current = await getReminder(userId, id)
    const { isPro } = await getPlan(userId)
    if (current.kind === "service" && current.done && !isPro) {
      const [, reopened] = await db.batch([
        lockUser(userId),
        db
          .update(reminders)
          .set(changes)
          .where(and(ownReminder(userId, id), underLimit(userId, false, { reopening: id })))
          .returning(),
      ])
      if (reopened.length === 0) throw expected(409, LIMIT_REACHED.free)
      await rescheduleReminderEmails(id)
      await forgetReminders(userId)
      return reopened[0]
    }
  }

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
