import { and, eq, gte, isNull, lte, ne, or, sql } from "drizzle-orm"

import { db } from "../config/db.js"
import { APP_URL, EMAIL_FROM, resend } from "../config/resend.js"
import { reminderEmails, reminders, subscriptions, users } from "../db/schema.js"
import { proTemplate } from "../templates/pro.template.js"
import { reminderTemplate } from "../templates/reminder.template.js"
import { PRO_PER_MONTH } from "./reminder.service.js"
import { isProSql } from "./subscription.service.js"

/*
 * Reminder emails, scheduled ahead on Resend.
 * - Warranty ending: Free gets one email 7 days before; Pro gets 30 days before, 7 days before and on the day.
 * - The user's own reminders: one email on the due day, on both plans.
 * - Every email goes out at 9 AM IST (03:30 UTC) on its day.
 * Resend schedules at most 30 days ahead, so an email further out is scheduled later by the
 * daily sweep (jobs/email-sweep.js), once it comes within 30 days.
 * Emails never block or fail a request: any problem is logged, and the next sweep tries again.
 */

const DAYS_BEFORE = {
  warranty: { free: [7], pro: [30, 7, 0] },
  service: { free: [0], pro: [0] },
}
const MAX_DAYS_BEFORE = 30
const SEND_TIME_UTC = "03:30:00" // 9 AM in India
const DAY = 24 * 60 * 60 * 1000
const WINDOW = 30 * DAY - 60 * 60 * 1000 // Resend's 30 days, with an hour to spare

const todayUTC = () => new Date().toISOString().slice(0, 10)
const addDays = (iso, days) => new Date(Date.parse(iso) + days * DAY).toISOString().slice(0, 10)
const sendTime = (sendOn) => new Date(`${sendOn}T${SEND_TIME_UTC}Z`)

/** The days this reminder's emails go out that Resend can schedule now: still ahead, within 30 days. */
function emailDays(reminder) {
  const now = Date.now()
  return DAYS_BEFORE[reminder.kind][reminder.isPro ? "pro" : "free"]
    .map((before) => ({ before, sendOn: addDays(reminder.due, -before) }))
    .filter(({ sendOn }) => {
      const at = sendTime(sendOn).getTime()
      return at > now && at <= now + WINDOW
    })
}

/** Open, unpaused reminders that may have an email to schedule, with who to send it to. */
function emailTargets(where) {
  const today = todayUTC()
  return db
    .select({
      id: reminders.id,
      title: reminders.title,
      kind: reminders.kind,
      due: reminders.due,
      email: users.email,
      name: users.name,
      isPro: sql`coalesce(${isProSql}, false)`.mapWith(Boolean),
    })
    .from(reminders)
    .innerJoin(users, eq(users.id, reminders.userId))
    .leftJoin(subscriptions, eq(subscriptions.userId, reminders.userId))
    .where(
      and(
        eq(reminders.done, false),
        eq(reminders.paused, false),
        gte(reminders.due, today),
        lte(reminders.due, addDays(today, 31 + MAX_DAYS_BEFORE)),
        where
      )
    )
}

/**
 * Schedules one email, once: the row is claimed first (unique per reminder and day), so
 * the sweep and a save at the same moment can't both send it. If Resend refuses, the claim
 * is dropped and the next sweep tries again.
 */
async function scheduleEmail(reminder, { before, sendOn }) {
  const [claim] = await db
    .insert(reminderEmails)
    .values({ reminderId: reminder.id, sendOn })
    .onConflictDoNothing()
    .returning({ id: reminderEmails.id })
  if (!claim) return false // already scheduled

  const { subject, html, text } = reminderTemplate({
    name: reminder.name,
    title: reminder.title,
    due: reminder.due,
    daysLeft: before,
    kind: reminder.kind,
    appUrl: APP_URL,
  })
  const { data, error } = await resend.emails.send(
    { from: EMAIL_FROM, to: reminder.email, subject, html, text, scheduledAt: sendTime(sendOn).toISOString() },
    { idempotencyKey: `reminder-email-${claim.id}` }
  )
  if (error) {
    await db.delete(reminderEmails).where(eq(reminderEmails.id, claim.id))
    throw new Error(`Resend: ${error.message}`)
  }
  await db.update(reminderEmails).set({ resendId: data.id }).where(eq(reminderEmails.id, claim.id))
  return true
}

/** Schedules every email these reminders need within the next 30 days. Returns how many were new. */
async function scheduleFor(where) {
  const targets = await emailTargets(where)
  let scheduled = 0
  for (const reminder of targets) {
    for (const day of emailDays(reminder)) {
      const added = await scheduleEmail(reminder, day).catch((error) => {
        console.error("[email] couldn't schedule", reminder.id, day.sendOn, error.message)
        return false
      })
      if (added) scheduled++
    }
  }
  return scheduled
}

/** Cancels emails on Resend by id. A failure (e.g. it was already sent) is logged, not thrown. */
export async function cancelEmails(resendIds) {
  if (!resend) return
  await Promise.all(
    resendIds.filter(Boolean).map(async (id) => {
      const { error } = await resend.emails.cancel(id)
      if (error) console.error("[email] couldn't cancel", id, error.message)
    })
  )
}

/**
 * The Resend ids of emails not yet sent for the reminders matching `where`. Read these
 * before deleting reminders (the rows go with them), then pass them to cancelEmails.
 */
export async function pendingEmails(where) {
  const rows = await db
    .select({ resendId: reminderEmails.resendId })
    .from(reminderEmails)
    .innerJoin(reminders, eq(reminders.id, reminderEmails.reminderId))
    .where(and(gte(reminderEmails.sendOn, todayUTC()), where))
  return rows.map((row) => row.resendId)
}

/** A new reminder: schedule what's within 30 days now; the sweep does the rest later. */
export async function scheduleReminderEmails(reminderId) {
  if (!resend) return
  await scheduleFor(eq(reminders.id, reminderId)).catch((error) =>
    console.error("[email] couldn't schedule for", reminderId, error.message)
  )
}

/**
 * A reminder changed (title, date, done, paused): cancel its emails still to come and
 * schedule them again from what it is now (nothing, if it's done or paused).
 */
export async function rescheduleReminderEmails(reminderId) {
  if (!resend) return
  try {
    const removed = await db
      .delete(reminderEmails)
      .where(and(eq(reminderEmails.reminderId, reminderId), gte(reminderEmails.sendOn, todayUTC())))
      .returning({ resendId: reminderEmails.resendId })
    await cancelEmails(removed.map((row) => row.resendId))
    await scheduleFor(eq(reminders.id, reminderId))
  } catch (error) {
    console.error("[email] couldn't reschedule for", reminderId, error.message)
  }
}

/** The daily sweep: schedules every email that has come within Resend's 30 days. */
export async function sweepReminderEmails() {
  if (!resend) return 0
  return scheduleFor(undefined)
}

/**
 * "You're Pro now", sent right away, once per subscription: the row is marked first, so
 * the return-from-Dodo confirm and the webhook (or a renewal) can't send it twice.
 */
export async function sendProEmail(userId, subscriptionId) {
  if (!resend) return
  try {
    const [marked] = await db
      .update(subscriptions)
      .set({ proEmailFor: subscriptionId })
      .where(
        and(
          eq(subscriptions.userId, userId),
          or(isNull(subscriptions.proEmailFor), ne(subscriptions.proEmailFor, subscriptionId))
        )
      )
      .returning({ renewsOn: subscriptions.currentPeriodEnd })
    if (!marked) return // already sent for this subscription

    const [user] = await db.select().from(users).where(eq(users.id, userId))
    const { subject, html, text } = proTemplate({
      name: user.name,
      renewsOn: marked.renewsOn?.toISOString() ?? null,
      remindersPerMonth: PRO_PER_MONTH,
      appUrl: APP_URL,
    })
    const { error } = await resend.emails.send(
      { from: EMAIL_FROM, to: user.email, subject, html, text },
      { idempotencyKey: `pro-email-${subscriptionId}` }
    )
    if (error) throw new Error(`Resend: ${error.message}`)
  } catch (error) {
    console.error("[email] couldn't send the Pro email", userId, error.message)
  }
}
