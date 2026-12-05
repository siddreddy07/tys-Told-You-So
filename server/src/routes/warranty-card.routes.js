import { Router } from "express"

import * as cardController from "../controllers/warranty-card.controller.js"
import { requireAuth } from "../middleware/require-auth.js"

export const warrantyCardRoutes = Router()

warrantyCardRoutes.use(requireAuth)

warrantyCardRoutes.get("/", cardController.list)
warrantyCardRoutes.get("/counts", cardController.counts)
warrantyCardRoutes.get("/search", cardController.search)
warrantyCardRoutes.post("/", cardController.create)
warrantyCardRoutes.get("/:id", cardController.get)
warrantyCardRoutes.patch("/:id", cardController.update)
warrantyCardRoutes.delete("/:id", cardController.remove)
