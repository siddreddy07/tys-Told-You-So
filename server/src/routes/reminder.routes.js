import { Router } from "express"

import * as reminderController from "../controllers/reminder.controller.js"
import { limits } from "../lib/rate-limit.js"
import { requireAuth } from "../middleware/require-auth.js"

export const reminderRoutes = Router()

reminderRoutes.use(requireAuth, limits.writes)

reminderRoutes.get("/", reminderController.list)
reminderRoutes.post("/", reminderController.create)
reminderRoutes.get("/:id", reminderController.get)
reminderRoutes.patch("/:id", reminderController.update)
reminderRoutes.delete("/:id", reminderController.remove)
