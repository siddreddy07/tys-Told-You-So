import { and, count, desc, eq, ilike, isNull, or, sql } from "drizzle-orm"

import { db } from "../config/db.js"
import { bills, reminders, warrantyCards } from "../db/schema.js"
import { cancelEmails, pendingEmails, scheduleReminderEmails } from "./email.service.js"
import { cached, forgetStuff, keys, MINUTE } from "../lib/cache.js"
import { currencyFor } from "./profile.service.js"
import { deleteFile } from "./upload.service.js"

function notFound() {
  return Object.assign(new Error("Warranty card not found"), { status: 404, expected: true })
}

/** Matches one card, only if it belongs to this user. */
const ownCard = (userId, id) => and(eq(warrantyCards.id, id), eq(warrantyCards.userId, userId))

// Warranty status, the same rule the app shows: "soon" means it ends in the next 30 days.
const ends = warrantyCards.warrantyEnds
const statusWhere = {
  expired: sql`${ends} < current_date`,
  soon: sql`${ends} between current_date and current_date + 30`,
  active: sql`${ends} > current_date + 30`,
  unknown: isNull(ends),
}

/** One page of the user's things, newest first, optionally by status and a search on name, brand or store. Cached 5 minutes. */
export function listCards(userId, query) {
  return cached(keys.stuff(userId), 5 * MINUTE, () => loadCards(userId, query), `list:${JSON.stringify(query)}`)
}

async function loadCards(userId, { status, q, limit, offset }) {
  const like = q ? `%${q}%` : null
  const where = and(
    eq(warrantyCards.userId, userId),
    status ? statusWhere[status] : undefined,
    like
      ? or(
          ilike(warrantyCards.name, like),
          ilike(warrantyCards.brand, like),
          ilike(warrantyCards.seller, like)
        )
      : undefined
  )
  const [cards, [{ total }]] = await Promise.all([
    db
      .select()
      .from(warrantyCards)
      .where(where)
      .orderBy(desc(warrantyCards.createdAt))
      .limit(limit)
      .offset(offset),
    db.select({ total: count() }).from(warrantyCards).where(where),
  ])
  return { cards, total }
}

/**
 * The user's things matched by name, newest first. With withoutBill, only those with no
 * bill yet (one bill per thing), for linking a bill.
 */
export async function searchCards(userId, { q, limit, withoutBill }) {
  // Escape LIKE's wildcards so "%" or "_" in the search are matched as typed.
  const like = `%${q.replace(/[\\%_]/g, "\\$&")}%`
  return db
    .select({
      id: warrantyCards.id,
      name: warrantyCards.name,
      brand: warrantyCards.brand,
      warrantyEnds: warrantyCards.warrantyEnds,
    })
    .from(warrantyCards)
    .leftJoin(bills, eq(bills.warrantyCardId, warrantyCards.id))
    .where(
      and(
        eq(warrantyCards.userId, userId),
        withoutBill ? isNull(bills.id) : undefined,
        ilike(warrantyCards.name, like)
      )
    )
    .orderBy(desc(warrantyCards.createdAt))
    .limit(limit)
}

/** How many things the user has, in all and by warranty status. Cached 5 minutes. */
export function countCards(userId) {
  return cached(keys.stuff(userId), 5 * MINUTE, () => loadCount(userId), "count")
}

async function loadCount(userId) {
  const [row] = await db
    .select({
      all: count(),
      active: count(sql`case when ${statusWhere.active} then 1 end`),
      soon: count(sql`case when ${statusWhere.soon} then 1 end`),
      expired: count(sql`case when ${statusWhere.expired} then 1 end`),
      unknown: count(sql`case when ${statusWhere.unknown} then 1 end`),
    })
    .from(warrantyCards)
    .where(eq(warrantyCards.userId, userId))
  return row
}

/** Keeps one "warranty ends" reminder per thing, in step with its end date (none once it has passed). */
async function syncWarrantyReminder(card) {
  const oldReminder = and(eq(reminders.warrantyCardId, card.id), eq(reminders.kind, "warranty"))
  // The old reminder's emails still to come are cancelled, and the new one's scheduled.
  const pending = await pendingEmails(oldReminder)
  await db.delete(reminders).where(oldReminder)
  await cancelEmails(pending)
  // UTC, like the database's current_date used by the filters above.
  const today = new Date().toISOString().slice(0, 10)
  if (!card.warrantyEnds || card.warrantyEnds < today) return
  const [created] = await db
    .insert(reminders)
    .values({
      userId: card.userId,
      warrantyCardId: card.id,
      title: `${card.name} warranty ends`,
      kind: "warranty",
      due: card.warrantyEnds,
    })
    .onConflictDoNothing() // two saves at once: the database keeps just one per thing
    .returning({ id: reminders.id })
  if (!created) return
  await scheduleReminderEmails(created.id)
}

export async function getCard(userId, id) {
  const [card] = await db.select().from(warrantyCards).where(ownCard(userId, id))
  if (!card) throw notFound()
  return card
}

export async function createCard(userId, card) {
  const [created] = await db
    .insert(warrantyCards)
    .values({ ...card, userId, currency: await currencyFor(userId, card.currency) })
    .returning()
  await syncWarrantyReminder(created)
  await forgetStuff(userId)
  return created
}

/** Only the fields sent are changed; null clears one. */
export async function updateCard(userId, id, changes) {
  const [updated] = await db
    .update(warrantyCards)
    .set(changes)
    .where(ownCard(userId, id))
    .returning()
  if (!updated) throw notFound()
  if ("warrantyEnds" in changes || "name" in changes) await syncWarrantyReminder(updated)
  await forgetStuff(userId)
  return updated
}

/**
 * Deletes the thing and everything about it: its bill (row and file on ImageKit),
 * and, through the database, its repairs and reminders.
 */
export async function deleteCard(userId, id) {
  // Its reminders (and their email rows) go with it, so read which emails are still to be sent first.
  const pending = await pendingEmails(and(eq(reminders.warrantyCardId, id), eq(reminders.userId, userId)))
  const cardBills = and(eq(bills.warrantyCardId, id), eq(bills.userId, userId))
  // One transaction: the bill rows and the card go together, or neither does.
  const [removedBills, [deleted]] = await db.batch([
    db.delete(bills).where(cardBills).returning({ fileId: bills.fileId }),
    db.delete(warrantyCards).where(ownCard(userId, id)).returning({ id: warrantyCards.id }),
  ])
  if (!deleted) throw notFound()
  // Files last, once the rows are gone. A failed file delete is logged, not thrown.
  await Promise.all([...removedBills.map((bill) => deleteFile(bill.fileId)), cancelEmails(pending)])
  await forgetStuff(userId)
}
