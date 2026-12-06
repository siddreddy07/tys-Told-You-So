import { Router } from "express"

import { getHomeStats } from "../services/analytics.service.js"

export const statsRoutes = Router()

/** Public: a few totals for the home page, never anyone's own data. */
statsRoutes.get("/", async (_req, res) => {
  try {
    res.json(await getHomeStats())
  } catch (error) {
    console.error("[stats]", error)
    res.status(500).json({ error: "Something went wrong. Try again." })
  }
})
