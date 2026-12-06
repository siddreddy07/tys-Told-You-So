import { Router } from "express"

import * as billController from "../controllers/bill.controller.js"
import { limits } from "../lib/rate-limit.js"
import { requireAuth } from "../middleware/require-auth.js"

export const billRoutes = Router()

billRoutes.use(requireAuth, limits.writes)

billRoutes.get("/", billController.list)
billRoutes.post("/", billController.create)
billRoutes.get("/:id", billController.get)
billRoutes.patch("/:id", billController.update)
billRoutes.delete("/:id", billController.remove)
