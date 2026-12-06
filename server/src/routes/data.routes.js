import { Router } from "express"

import { limits } from "../lib/rate-limit.js"
import { requireAuth } from "../middleware/require-auth.js"
import { deleteAllData, exportAll } from "../services/export.service.js"

export const dataRoutes = Router()

dataRoutes.use(requireAuth, limits.dataExportDelete)

/** Download: everything the signed-in user has, as JSON. */
dataRoutes.get("/", async (req, res) => {
  try {
    res.json(await exportAll(req.user))
  } catch (error) {
    console.error("[export]", error)
    res.status(500).json({ error: "Couldn’t gather your data. Try again." })
  }
})

/** Deletes everything they saved. Their account and profile stay. */
dataRoutes.delete("/", async (req, res) => {
  try {
    await deleteAllData(req.user.id)
    res.status(204).end()
  } catch (error) {
    console.error("[export.delete]", error)
    res.status(500).json({ error: "Couldn’t delete your data. Try again." })
  }
})
