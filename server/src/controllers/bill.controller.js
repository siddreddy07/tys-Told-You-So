import { z } from "zod"

import * as billService from "../services/bill.service.js"

const MAX_BILL_SIZE = 10 * 1024 * 1024 // 10 MB

const billSchema = z.object({
  url: z.url("Enter a valid file link"),
  name: z.string({ error: "File name is required" }).trim().min(1, "File name is required").max(200),
  size: z
    .number({ error: "File size is required" })
    .int()
    .positive("File is empty")
    .max(MAX_BILL_SIZE, "Bills can be up to 10 MB"),
  mimeType: z
    .string({ error: "File type is required" })
    .refine(
      (type) => type.startsWith("image/") || type === "application/pdf",
      "Bills must be an image or a PDF"
    ),
  warrantyCardId: z.uuid("Unknown warranty card").nullable().optional(),
})

const updateSchema = billSchema
  .partial()
  .refine((body) => Object.keys(body).length > 0, "Nothing to update")

const idSchema = z.uuid()

function handleError(res, where, error) {
  if (error.expected) return res.status(error.status).json({ error: error.message })
  console.error(`[bills.${where}]`, error)
  return res.status(500).json({ error: "Something went wrong. Try again." })
}

/** A bad id can't match any bill, so it's a plain 404. */
function badId(res) {
  return res.status(404).json({ error: "Bill not found" })
}

export async function list(req, res) {
  try {
    res.json({ bills: await billService.listBills(req.user.id) })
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
