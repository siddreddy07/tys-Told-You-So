import { z } from "zod"

import * as authService from "../services/auth.service.js"
import { withProfile } from "../services/profile.service.js"

const signUpSchema = z.object({
  name: z.string().trim().min(1).max(60).optional(),
  email: z.email(),
  password: z.string().min(8, "Password needs at least 8 characters"),
})

const signInSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
})

/** Expected failures get their own status; anything else is logged and sent as a plain 500. */
function handleError(res, where, error) {
  if (error.expected) {
    return res.status(error.status).json({ error: error.message })
  }
  console.error(`[auth.${where}]`, error)
  return res.status(500).json({ error: "Something went wrong. Try again." })
}

export async function signUp(req, res) {
  try {
    const body = signUpSchema.safeParse(req.body)
    if (!body.success) {
      return res.status(400).json({ error: body.error.issues[0].message })
    }
    const user = await withProfile(await authService.signUp(body.data))
    res.status(201).json({ user })
  } catch (error) {
    return handleError(res, "signUp", error)
  }
}

export async function signIn(req, res) {
  try {
    const body = signInSchema.safeParse(req.body)
    if (!body.success) {
      return res.status(400).json({ error: "Enter your email and password" })
    }
    const user = await withProfile(await authService.signIn(body.data))
    res.json({ user })
  } catch (error) {
    return handleError(res, "signIn", error)
  }
}

export async function signOut(_req, res) {
  try {
    await authService.signOut()
    res.json({ ok: true })
  } catch (error) {
    return handleError(res, "signOut", error)
  }
}

export async function me(_req, res) {
  try {
    const user = await withProfile(await authService.getCurrentUser())
    res.json({ user })
  } catch (error) {
    return handleError(res, "me", error)
  }
}
