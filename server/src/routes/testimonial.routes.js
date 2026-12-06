import { Router } from "express"

import * as testimonialController from "../controllers/testimonial.controller.js"
import { limits } from "../lib/rate-limit.js"
import { optionalAuth, requireAuth } from "../middleware/require-auth.js"

export const testimonialRoutes = Router()

// Anyone can read and write one; only the signed-in writer can change or delete theirs.
testimonialRoutes.get("/", testimonialController.list)
testimonialRoutes.post("/", limits.testimonial, optionalAuth, testimonialController.create)
testimonialRoutes.get("/:id", testimonialController.get)
testimonialRoutes.patch("/:id", requireAuth, testimonialController.update)
testimonialRoutes.delete("/:id", requireAuth, testimonialController.remove)
