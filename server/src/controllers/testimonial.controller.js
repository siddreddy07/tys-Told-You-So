import { z } from "zod"

import { AVATAR_COLORS } from "../db/schema.js"
import * as testimonialService from "../services/testimonial.service.js"

const testimonialSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(60),
  avatarColor: z.enum(AVATAR_COLORS, "Pick one of the avatar colours"),
  description: z.string().trim().min(1, "Description is required").max(500),
})

const updateSchema = testimonialSchema
  .partial()
  .refine((body) => Object.keys(body).length > 0, "Nothing to update")

const idSchema = z.uuid()

function handleError(res, where, error) {
  if (error.expected) return res.status(error.status).json({ error: error.message })
  console.error(`[testimonials.${where}]`, error)
  return res.status(500).json({ error: "Something went wrong. Try again." })
}

/** A bad id can't match any testimonial, so it's a plain 404. */
function badId(res) {
  return res.status(404).json({ error: "Testimonial not found" })
}

export async function list(_req, res) {
  try {
    res.json({ testimonials: await testimonialService.listTestimonials() })
  } catch (error) {
    return handleError(res, "list", error)
  }
}

export async function get(req, res) {
  try {
    if (!idSchema.safeParse(req.params.id).success) return badId(res)
    res.json({ testimonial: await testimonialService.getTestimonial(req.params.id) })
  } catch (error) {
    return handleError(res, "get", error)
  }
}

export async function create(req, res) {
  try {
    const body = testimonialSchema.safeParse(req.body)
    if (!body.success) return res.status(400).json({ error: body.error.issues[0].message })
    const testimonial = await testimonialService.createTestimonial(req.user?.id ?? null, body.data)
    res.status(201).json({ testimonial })
  } catch (error) {
    return handleError(res, "create", error)
  }
}

export async function update(req, res) {
  try {
    if (!idSchema.safeParse(req.params.id).success) return badId(res)
    const body = updateSchema.safeParse(req.body)
    if (!body.success) return res.status(400).json({ error: body.error.issues[0].message })
    const testimonial = await testimonialService.updateTestimonial(req.user.id, req.params.id, body.data)
    res.json({ testimonial })
  } catch (error) {
    return handleError(res, "update", error)
  }
}

export async function remove(req, res) {
  try {
    if (!idSchema.safeParse(req.params.id).success) return badId(res)
    await testimonialService.deleteTestimonial(req.user.id, req.params.id)
    res.status(204).end()
  } catch (error) {
    return handleError(res, "remove", error)
  }
}
