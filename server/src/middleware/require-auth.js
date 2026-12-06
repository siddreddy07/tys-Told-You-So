import { getCurrentUser } from "../services/auth.service.js"
import { getOrCreateProfile } from "../services/profile.service.js"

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

/**
 * Admins only. Not signed in: 401. Signed in but a plain user: 403. The role is read from the
 * database on every request, never from anything the app sends.
 */
export async function requireAdmin(req, res, next) {
  await requireAuth(req, res, async () => {
    try {
      const { userType } = await getOrCreateProfile(req.user.id)
      if (userType !== "admin") return res.status(403).json({ error: "Not allowed" })
      next()
    } catch (error) {
      console.error("[requireAdmin]", error)
      res.status(500).json({ error: "Something went wrong. Try again." })
    }
  })
}
