import { Router } from "express"

import * as repairController from "../controllers/repair.controller.js"
import { limits } from "../lib/rate-limit.js"
import { requireAuth } from "../middleware/require-auth.js"

export const repairRoutes = Router()

repairRoutes.use(requireAuth, limits.writes)

repairRoutes.get("/", repairController.list)
repairRoutes.post("/", repairController.create)
repairRoutes.get("/:id", repairController.get)
repairRoutes.patch("/:id", repairController.update)
repairRoutes.delete("/:id", repairController.remove)
