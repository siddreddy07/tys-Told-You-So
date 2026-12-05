import { z } from "zod"

import { billFileSchema } from "../lib/bill-file.js"
import { pagingSchema } from "../lib/paging.js"
import * as billService from "../services/bill.service.js"

const billSchema = billFileSchema.extend({
  url: z.url("Enter a valid file link"),
  fileId: z.string({ error: "File id is required" }).trim().min(1, "File id is required"),
  warrantyCardId: z.uuid("Unknown warranty card").nullable().optional(),
})

const updateSchema = billSchema
  .partial()
  .refine((body) => Object.keys(body).length > 0, "Nothing to update")

const idSchema = z.uuid()

const listSchema = pagingSchema.extend({
  q: z.string().trim().max(200).optional(),
  linked: z.enum(["linked", "unlinked"]).optional(),
  warrantyCardId: z.uuid("Unknown warranty card").optional(),
})

function handleError(res, where, error) {
  if (error.expected) return res.status(error.status).json({ error: error.message })
  console.error(`[bills.${where}]`, error)
  return res.status(500).json({ error: "Something went wrong. Try again." })
}

/** A bad id can't match any bill, so it's a plain 404. */
function badId(res) {
  return res.status(404).json({ error: "Bill not found" })
}

/** ?q=&linked=linked|unlinked&warrantyCardId=&limit=10&offset=0 → { bills, total }, newest first */
export async function list(req, res) {
  try {
    const query = listSchema.safeParse(req.query)
    if (!query.success) return res.status(400).json({ error: query.error.issues[0].message })
    res.json(await billService.listBills(req.user.id, query.data))
  } catch (error) {
    return handleError(res, "list", error)
  }
}

export async function get(req, res) {
  try {
    if (!idSchema.safeParse(req.params.id).success) return badId(res)
    res.json({ bill: await billService.getBill(req.user.id, req.params.id) })
  } catch (error) {
    return handleError(res, "get", error)
  }
}

export async function create(req, res) {
  try {
    const body = billSchema.safeParse(req.body)
    if (!body.success) return res.status(400).json({ error: body.error.issues[0].message })
    const bill = await billService.createBill(req.user.id, body.data)
    res.status(201).json({ bill })
  } catch (error) {
    return handleError(res, "create", error)
  }
}

export async function update(req, res) {
  try {
    if (!idSchema.safeParse(req.params.id).success) return badId(res)
    const body = updateSchema.safeParse(req.body)
    if (!body.success) return res.status(400).json({ error: body.error.issues[0].message })
    const bill = await billService.updateBill(req.user.id, req.params.id, body.data)
    res.json({ bill })
  } catch (error) {
    return handleError(res, "update", error)
  }
}

export async function remove(req, res) {
  try {
    if (!idSchema.safeParse(req.params.id).success) return badId(res)
    await billService.deleteBill(req.user.id, req.params.id)
    res.status(204).end()
  } catch (error) {
    return handleError(res, "remove", error)
  }
}
