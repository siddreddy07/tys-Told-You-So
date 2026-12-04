import { and, desc, eq } from "drizzle-orm"

import { db } from "../config/db.js"
import { warrantyCards } from "../db/schema.js"

function notFound() {
  return Object.assign(new Error("Warranty card not found"), { status: 404, expected: true })
}

/** Matches one card, only if it belongs to this user. */
const ownCard = (userId, id) => and(eq(warrantyCards.id, id), eq(warrantyCards.userId, userId))

export async function listCards(userId) {
  return db
    .select()
    .from(warrantyCards)
    .where(eq(warrantyCards.userId, userId))
    .orderBy(desc(warrantyCards.createdAt))
}

export async function getCard(userId, id) {
  const [card] = await db.select().from(warrantyCards).where(ownCard(userId, id))
  if (!card) throw notFound()
  return card
}

export async function createCard(userId, card) {
  const [created] = await db
    .insert(warrantyCards)
    .values({ ...card, userId })
    .returning()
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
  return updated
}

/** Deletes the card. Its bills stay, unlinked (warrantyCardId becomes null). */
export async function deleteCard(userId, id) {
  const [deleted] = await db
    .delete(warrantyCards)
    .where(ownCard(userId, id))
    .returning({ id: warrantyCards.id })
  if (!deleted) throw notFound()
}
