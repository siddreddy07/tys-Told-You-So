import { z } from "zod"

import { pagingSchema } from "../lib/paging.js"
import * as reminderService from "../services/reminder.service.js"

const reminderSchema = z.object({
  title: z.string().trim().min(1, "Write what to remind you about").max(120),
  due: z.iso.date("Pick a date"),
  warrantyCardId: z.uuid("Unknown warranty card").nullable().optional(),
})

const updateSchema = reminderSchema
  .partial()
  .extend({ done: z.boolean().optional(), paused: z.boolean().optional() })
  .refine((body) => Object.keys(body).length > 0, "Nothing to update")

const listSchema = pagingSchema.extend({
  done: z.enum(["true", "false"]).transform((v) => v === "true").optional(),
  warrantyCardId: z.uuid("Unknown warranty card").optional(),
})

const idSchema = z.uuid()

function handleError(res, where, error) {
  if (error.expected) return res.status(error.status).json({ error: error.message })
  console.error(`[reminders.${where}]`, error)
  return res.status(500).json({ error: "Something went wrong. Try again." })
}

/** A bad id can't match any reminder, so it's a plain 404. */
function badId(res) {
  return res.status(404).json({ error: "Reminder not found" })
}

/** ?done=true|false&warrantyCardId=&limit=10&offset=0 → { reminders, total } */
export async function list(req, res) {
  try {
    const query = listSchema.safeParse(req.query)
    if (!query.success) return res.status(400).json({ error: query.error.issues[0].message })
    res.json(await reminderService.listReminders(req.user.id, query.data))
  } catch (error) {
    return handleError(res, "list", error)
  }
}

export async function get(req, res) {
  try {
    if (!idSchema.safeParse(req.params.id).success) return badId(res)
    res.json({ reminder: await reminderService.getReminder(req.user.id, req.params.id) })
  } catch (error) {
    return handleError(res, "get", error)
  }
}

export async function create(req, res) {
  try {
    const body = reminderSchema.safeParse(req.body)
    if (!body.success) return res.status(400).json({ error: body.error.issues[0].message })
    const reminder = await reminderService.createReminder(req.user.id, body.data)
    res.status(201).json({ reminder })
  } catch (error) {
    return handleError(res, "create", error)
  }
}

export async function update(req, res) {
  try {
    if (!idSchema.safeParse(req.params.id).success) return badId(res)
    const body = updateSchema.safeParse(req.body)
    if (!body.success) return res.status(400).json({ error: body.error.issues[0].message })
    const reminder = await reminderService.updateReminder(req.user.id, req.params.id, body.data)
    res.json({ reminder })
  } catch (error) {
    return handleError(res, "update", error)
  }
}

export async function remove(req, res) {
  try {
    if (!idSchema.safeParse(req.params.id).success) return badId(res)
    await reminderService.deleteReminder(req.user.id, req.params.id)
    res.status(204).end()
  } catch (error) {
    return handleError(res, "remove", error)
  }
}
