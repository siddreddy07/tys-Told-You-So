import { and, asc, eq, gte } from "drizzle-orm"

import { db } from "../config/db.js"
import { APP_URL } from "../config/resend.js"
import { reminders } from "../db/schema.js"
import { proTemplate } from "../templates/pro.template.js"
import { reminderTemplate } from "../templates/reminder.template.js"
import { PRO_PER_MONTH } from "../services/reminder.service.js"
import { getPlan } from "../services/subscription.service.js"

/*
 * Email previews in the browser, for development only (not mounted in production).
 * They use the signed-in user's real data, so open them in the browser you're logged in with.
 */

/** GET /dev/emails/pro: the "You're Pro now" email, with your name and your plan's renewal date. */
export async function proEmail(req, res) {
  const plan = await getPlan(req.user.id)
  const { html } = proTemplate({
    name: req.user.name,
    renewsOn: plan.proUntil ? new Date(plan.proUntil).toISOString() : null,
    remindersPerMonth: PRO_PER_MONTH,
    appUrl: APP_URL,
  })
  res.type("html").send(html)
}

/** GET /dev/emails/reminder: the email for your soonest open reminder. */
export async function reminderEmail(req, res) {
  const today = new Date().toISOString().slice(0, 10)
  const [next] = await db
    .select()
    .from(reminders)
    .where(and(eq(reminders.userId, req.user.id), eq(reminders.done, false), gte(reminders.due, today)))
    .orderBy(asc(reminders.due))
    .limit(1)
  if (!next) return res.status(404).type("text").send("Add a reminder in the app first; this previews its email.")
  const daysLeft = Math.round((Date.parse(next.due) - Date.parse(today)) / 86400000)
  const { html } = reminderTemplate({
    name: req.user.name,
    title: next.title,
    due: next.due,
    daysLeft,
    kind: next.kind,
    appUrl: APP_URL,
  })
  res.type("html").send(html)
}
