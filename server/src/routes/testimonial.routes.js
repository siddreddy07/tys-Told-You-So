import { Router } from "express"

import * as testimonialController from "../controllers/testimonial.controller.js"
import { limits } from "../lib/rate-limit.js"
import { requireAuth } from "../middleware/require-auth.js"

export const testimonialRoutes = Router()

// Anyone can read. Only a signed-in person can write, once; after that no one can edit or delete it.
testimonialRoutes.get("/", testimonialController.list)
testimonialRoutes.get("/mine", requireAuth, testimonialController.mine)
testimonialRoutes.post("/", requireAuth, limits.testimonial, testimonialController.create)
