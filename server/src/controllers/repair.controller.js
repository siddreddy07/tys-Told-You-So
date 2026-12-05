import { z } from "zod"

import { currencySchema } from "../lib/currency.js"
import { pagingSchema } from "../lib/paging.js"
import * as repairService from "../services/repair.service.js"

const repairSchema = z.object({
  warrantyCardId: z.uuid("Unknown warranty card"),
  content: z.string().trim().min(1, "Write what was done").max(500),
  cost: z.number().nonnegative().nullable().optional(),
  currency: currencySchema.optional(),
})

const updateSchema = repairSchema
  .partial()
  .refine((body) => Object.keys(body).length > 0, "Nothing to update")

const listSchema = pagingSchema.extend({
  warrantyCardId: z.uuid("Unknown warranty card").optional(),
})

const idSchema = z.uuid()

function handleError(res, where, error) {
  if (error.expected) return res.status(error.status).json({ error: error.message })
  console.error(`[repairs.${where}]`, error)
  return res.status(500).json({ error: "Something went wrong. Try again." })
}

/** A bad id can't match any repair, so it's a plain 404. */
function badId(res) {
  return res.status(404).json({ error: "Repair not found" })
}

/** ?warrantyCardId=&limit=10&offset=0 → { repairs, total } */
export async function list(req, res) {
  try {
    const query = listSchema.safeParse(req.query)
    if (!query.success) return res.status(400).json({ error: query.error.issues[0].message })
    res.json(await repairService.listRepairs(req.user.id, query.data))
  } catch (error) {
    return handleError(res, "list", error)
  }
}

export async function get(req, res) {
  try {
    if (!idSchema.safeParse(req.params.id).success) return badId(res)
    res.json({ repair: await repairService.getRepair(req.user.id, req.params.id) })
  } catch (error) {
    return handleError(res, "get", error)
  }
}

export async function create(req, res) {
  try {
    const body = repairSchema.safeParse(req.body)
    if (!body.success) return res.status(400).json({ error: body.error.issues[0].message })
    const repair = await repairService.createRepair(req.user.id, body.data)
    res.status(201).json({ repair })
  } catch (error) {
    return handleError(res, "create", error)
  }
}

export async function update(req, res) {
  try {
    if (!idSchema.safeParse(req.params.id).success) return badId(res)
    const body = updateSchema.safeParse(req.body)
    if (!body.success) return res.status(400).json({ error: body.error.issues[0].message })
    const repair = await repairService.updateRepair(req.user.id, req.params.id, body.data)
    res.json({ repair })
  } catch (error) {
    return handleError(res, "update", error)
  }
}

export async function remove(req, res) {
  try {
    if (!idSchema.safeParse(req.params.id).success) return badId(res)
    await repairService.deleteRepair(req.user.id, req.params.id)
    res.status(204).end()
  } catch (error) {
    return handleError(res, "remove", error)
  }
}
