import { Router } from "express"
import { z } from "zod"

import { limits } from "../lib/rate-limit.js"
import { requireAdmin } from "../middleware/require-auth.js"
import { getAnalytics } from "../services/analytics.service.js"

export const adminRoutes = Router()

adminRoutes.use(requireAdmin, limits.writes)

function fail(res, where, error) {
  if (error.expected) return res.status(error.status).json({ error: error.message })
  console.error(`[admin.${where}]`, error)
  res.status(500).json({ error: "Something went wrong. Try again." })
}

const rangeSchema = z.object({
  days: z.coerce.number().pipe(z.union([z.literal(7), z.literal(30), z.literal(90)])).default(30),
})

/** The numbers behind the dashboard: ?days=7|30|90 (default 30). Counts only, no one's data. */
adminRoutes.get("/analytics", async (req, res) => {
  try {
    const query = rangeSchema.safeParse(req.query)
    if (!query.success) return res.status(400).json({ error: "days must be 7, 30 or 90" })
    res.json(await getAnalytics(query.data.days))
  } catch (error) {
    fail(res, "analytics", error)
  }
})
