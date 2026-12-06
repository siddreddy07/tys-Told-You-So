import { asc, eq } from "drizzle-orm"

import { db } from "../config/db.js"
import { bills, reminders, repairs, warrantyCards } from "../db/schema.js"
import { forgetStuff } from "../lib/cache.js"
import { cancelEmails, pendingEmails } from "./email.service.js"
import { getOrCreateProfile } from "./profile.service.js"
import { deleteFile } from "./upload.service.js"

/** Drops what only the server cares about (owner id, the ImageKit file id). */
function clean({ userId: _userId, fileId: _fileId, ...rest }) {
  return rest
}

/** Everything the user has, as plain lists (a bill, repair or reminder names its thing by warrantyCardId). */
export async function exportAll(user) {
  const [profile, things, allBills, allRepairs, allReminders] = await Promise.all([
    getOrCreateProfile(user.id),
    db.select().from(warrantyCards).where(eq(warrantyCards.userId, user.id)).orderBy(asc(warrantyCards.createdAt)),
    db.select().from(bills).where(eq(bills.userId, user.id)).orderBy(asc(bills.createdAt)),
    db.select().from(repairs).where(eq(repairs.userId, user.id)).orderBy(asc(repairs.createdAt)),
    db.select().from(reminders).where(eq(reminders.userId, user.id)).orderBy(asc(reminders.due)),
  ])
  return {
    exportedAt: new Date().toISOString(),
    account: { name: user.name, email: user.email, currency: profile.currency },
    things: things.map(clean),
    bills: allBills.map(clean),
    repairs: allRepairs.map(clean),
    reminders: allReminders.map(clean),
  }
}

/**
 * Deletes everything the user saved: things, bills (rows, then the ImageKit files), repairs and
 * reminders (and their scheduled emails). Their account, profile and plan stay.
 */
export async function deleteAllData(userId) {
  // Emails still to be sent go with the reminder rows, so read them first.
  const pending = await pendingEmails(eq(reminders.userId, userId))
  // One transaction: all of it goes, or none of it. Repairs go with their things.
  const [removedBills] = await db.batch([
    db.delete(bills).where(eq(bills.userId, userId)).returning({ fileId: bills.fileId }),
    db.delete(reminders).where(eq(reminders.userId, userId)),
    db.delete(warrantyCards).where(eq(warrantyCards.userId, userId)),
  ])
  // Files last, once the rows are gone. A failed file delete is logged, not thrown.
  await Promise.all([...removedBills.map((bill) => deleteFile(bill.fileId)), cancelEmails(pending)])
  await forgetStuff(userId)
}
