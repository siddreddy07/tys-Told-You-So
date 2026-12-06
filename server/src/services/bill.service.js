import { and, count, desc, eq, getTableColumns, ilike, isNotNull, isNull, or } from "drizzle-orm"

import { db } from "../config/db.js"
import { bills, warrantyCards } from "../db/schema.js"
import { cached, forgetDocs, keys, MINUTE } from "../lib/cache.js"
import { deleteFile, verifyBillFile } from "./upload.service.js"
import { getCard } from "./warranty-card.service.js"

function expected(status, message) {
  return Object.assign(new Error(message), { status, expected: true })
}

/** Matches one bill, only if it belongs to this user. */
const ownBill = (userId, id) => and(eq(bills.id, id), eq(bills.userId, userId))

/** The card must be the user's own (getCard throws 404 if not) and must not have a bill yet. */
async function checkCardFree(userId, warrantyCardId, billId) {
  await getCard(userId, warrantyCardId)
  const [taken] = await db
    .select({ id: bills.id })
    .from(bills)
    .where(eq(bills.warrantyCardId, warrantyCardId))
  if (taken && taken.id !== billId) {
    throw expected(409, "This warranty card already has a bill")
  }
}

/** Two requests racing for the same card: the unique constraint catches the second one. */
function isDuplicateCard(error) {
  return (error.code ?? error.cause?.code) === "23505"
}

/**
 * One page of the user's bills, newest first, each with its thing's name (null if unlinked).
 * q matches the file name or the thing's name; linked: "linked" or "unlinked" narrows it.
 * Cached 5 minutes.
 */
export function listBills(userId, query) {
  return cached(keys.docs(userId), 5 * MINUTE, () => loadBills(userId, query), JSON.stringify(query))
}

async function loadBills(userId, { q, linked, warrantyCardId, limit, offset }) {
  // Escape LIKE's wildcards so "%" or "_" in the search are matched as typed.
  const like = q ? `%${q.replace(/[\\%_]/g, "\\$&")}%` : null
  const where = and(
    eq(bills.userId, userId),
    warrantyCardId ? eq(bills.warrantyCardId, warrantyCardId) : undefined,
    linked === "linked" ? isNotNull(bills.warrantyCardId) : undefined,
    linked === "unlinked" ? isNull(bills.warrantyCardId) : undefined,
    like ? or(ilike(bills.name, like), ilike(warrantyCards.name, like)) : undefined
  )
  const [rows, [{ total }]] = await Promise.all([
    db
      .select({ ...getTableColumns(bills), cardName: warrantyCards.name })
      .from(bills)
      .leftJoin(warrantyCards, eq(bills.warrantyCardId, warrantyCards.id))
      .where(where)
      .orderBy(desc(bills.createdAt))
      .limit(limit)
      .offset(offset),
    db
      .select({ total: count() })
      .from(bills)
      .leftJoin(warrantyCards, eq(bills.warrantyCardId, warrantyCards.id))
      .where(where),
  ])
  return { bills: rows, total }
}

export async function getBill(userId, id) {
  const [bill] = await db.select().from(bills).where(ownBill(userId, id))
  if (!bill) throw expected(404, "Bill not found")
  return bill
}

/**
 * The file details the client sent, with url, size and type replaced by what ImageKit really has.
 * If the bill can't be saved, its file is deleted from ImageKit so nothing is left behind.
 */
export async function createBill(userId, { warrantyCardId, ...file }) {
  try {
    if (warrantyCardId) await checkCardFree(userId, warrantyCardId)
    Object.assign(file, await verifyBillFile(file.fileId))
    const [created] = await db
      .insert(bills)
      .values({ ...file, userId, warrantyCardId: warrantyCardId ?? null })
      .returning()
    await forgetDocs(userId)
    return created
  } catch (error) {
    await deleteFile(file.fileId)
    if (isDuplicateCard(error)) throw expected(409, "This warranty card already has a bill")
    throw error
  }
}

/** Change the file details, link to a card, or unlink (warrantyCardId: null). */
export async function updateBill(userId, id, changes) {
  await getBill(userId, id)
  if (changes.warrantyCardId) await checkCardFree(userId, changes.warrantyCardId, id)
  if (changes.fileId) Object.assign(changes, await verifyBillFile(changes.fileId))
  try {
    const [updated] = await db
      .update(bills)
      .set(changes)
      .where(ownBill(userId, id))
      .returning()
    await forgetDocs(userId)
    return updated
  } catch (error) {
    if (isDuplicateCard(error)) throw expected(409, "This warranty card already has a bill")
    throw error
  }
}

/** Deletes the bill, then its file on ImageKit. */
export async function deleteBill(userId, id) {
  const [deleted] = await db
    .delete(bills)
    .where(ownBill(userId, id))
    .returning({ fileId: bills.fileId })
  if (!deleted) throw expected(404, "Bill not found")
  await deleteFile(deleted.fileId)
  await forgetDocs(userId)
}
