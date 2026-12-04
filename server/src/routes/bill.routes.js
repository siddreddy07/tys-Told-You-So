import { Router } from "express"

import * as billController from "../controllers/bill.controller.js"
import { requireAuth } from "../middleware/require-auth.js"

export const billRoutes = Router()

billRoutes.use(requireAuth)

billRoutes.get("/", billController.list)
billRoutes.post("/", billController.create)
billRoutes.get("/:id", billController.get)
billRoutes.patch("/:id", billController.update)
billRoutes.delete("/:id", billController.remove)
