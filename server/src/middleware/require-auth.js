import { getCurrentUser } from "../services/auth.service.js"

/** Lets the request through only when signed in, and puts the user on req.user. */
export async function requireAuth(req, res, next) {
  try {
    req.user = await getCurrentUser()
    next()
  } catch (error) {
    if (error.expected) return res.status(error.status).json({ error: error.message })
    console.error("[requireAuth]", error)
    res.status(500).json({ error: "Something went wrong. Try again." })
  }
}

/** Never blocks: puts the user on req.user when signed in, or null when not. */
export async function optionalAuth(req, _res, next) {
  req.user = await getCurrentUser().catch(() => null)
  next()
}
