import { z } from "zod"

import * as testimonialService from "../services/testimonial.service.js"

const testimonialSchema = z.object({
  description: z.string().trim().min(1, "Write a few words first").max(300, "Keep it under 300 characters"),
})

function handleError(res, where, error) {
  if (error.expected) return res.status(error.status).json({ error: error.message })
  console.error(`[testimonials.${where}]`, error)
  return res.status(500).json({ error: "Something went wrong. Try again." })
}

export async function list(_req, res) {
  try {
    res.json(await testimonialService.listTestimonials())
  } catch (error) {
    return handleError(res, "list", error)
  }
}

export async function mine(req, res) {
  try {
    res.json({ testimonial: await testimonialService.myTestimonial(req.user.id) })
  } catch (error) {
    return handleError(res, "mine", error)
  }
}

export async function create(req, res) {
  try {
    const body = testimonialSchema.safeParse(req.body)
    if (!body.success) return res.status(400).json({ error: body.error.issues[0].message })
    const testimonial = await testimonialService.createTestimonial(req.user, body.data.description)
    res.status(201).json({ testimonial })
  } catch (error) {
    return handleError(res, "create", error)
  }
}
