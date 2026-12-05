import { z } from "zod"

import { currencySchema } from "../lib/currency.js"
import { pagingSchema } from "../lib/paging.js"
import * as cardService from "../services/warranty-card.service.js"

const optionalText = z.string().trim().max(120).nullable().optional()
const optionalDate = z.iso.date().nullable().optional()

const cardSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  brand: optionalText,
  category: z.enum(["Electronics", "Kitchen", "Home", "Vehicles", "Other"]).nullable().optional(),
  seller: optionalText,
  price: z.number().nonnegative().nullable().optional(),
  currency: currencySchema.optional(),
  purchaseDate: optionalDate,
  warrantyEnds: optionalDate,
})

const updateSchema = cardSchema
  .partial()
  .refine((body) => Object.keys(body).length > 0, "Nothing to update")

const idSchema = z.uuid()

const listSchema = pagingSchema.extend({
  status: z.enum(["active", "soon", "expired", "unknown"]).optional(),
  q: z.string().trim().max(120).optional(),
})

const searchSchema = z.object({
  q: z.string().trim().min(1, "Type a name to search").max(120),
  limit: z.coerce.number().int().min(1).max(20).default(10),
  // "true" for linking a bill: leaves out things that already have one.
  withoutBill: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
})

function handleError(res, where, error) {
  if (error.expected) return res.status(error.status).json({ error: error.message })
  console.error(`[cards.${where}]`, error)
  return res.status(500).json({ error: "Something went wrong. Try again." })
}

/** A bad id can't match any card, so it's a plain 404. */
function badId(res) {
  return res.status(404).json({ error: "Warranty card not found" })
}

/** ?status=active|soon|expired|unknown&q=&limit=10&offset=0 → { cards, total } */
export async function list(req, res) {
  try {
    const query = listSchema.safeParse(req.query)
    if (!query.success) return res.status(400).json({ error: query.error.issues[0].message })
    res.json(await cardService.listCards(req.user.id, query.data))
  } catch (error) {
    return handleError(res, "list", error)
  }
}

/** ?q=tv&limit=10&withoutBill=true → { cards: [{ id, name, brand, warrantyEnds }] }, matched by name. q is required. */
export async function search(req, res) {
  try {
    const query = searchSchema.safeParse(req.query)
    if (!query.success) return res.status(400).json({ error: query.error.issues[0].message })
    res.json({ cards: await cardService.searchCards(req.user.id, query.data) })
  } catch (error) {
    return handleError(res, "search", error)
  }
}

export async function counts(req, res) {
  try {
    res.json({ counts: await cardService.countCards(req.user.id) })
  } catch (error) {
    return handleError(res, "counts", error)
  }
}

export async function get(req, res) {
  try {
    if (!idSchema.safeParse(req.params.id).success) return badId(res)
    res.json({ card: await cardService.getCard(req.user.id, req.params.id) })
  } catch (error) {
    return handleError(res, "get", error)
  }
}

export async function create(req, res) {
  try {
    const body = cardSchema.safeParse(req.body)
    if (!body.success) return res.status(400).json({ error: body.error.issues[0].message })
    const card = await cardService.createCard(req.user.id, body.data)
    res.status(201).json({ card })
  } catch (error) {
    return handleError(res, "create", error)
  }
}

export async function update(req, res) {
  try {
    if (!idSchema.safeParse(req.params.id).success) return badId(res)
    const body = updateSchema.safeParse(req.body)
    if (!body.success) return res.status(400).json({ error: body.error.issues[0].message })
    const card = await cardService.updateCard(req.user.id, req.params.id, body.data)
    res.json({ card })
  } catch (error) {
    return handleError(res, "update", error)
  }
}

export async function remove(req, res) {
  try {
    if (!idSchema.safeParse(req.params.id).success) return badId(res)
    await cardService.deleteCard(req.user.id, req.params.id)
    res.status(204).end()
  } catch (error) {
    return handleError(res, "remove", error)
  }
}
