import { Router } from "express"

import * as uploadController from "../controllers/upload.controller.js"
import { limits } from "../lib/rate-limit.js"
import { requireAuth } from "../middleware/require-auth.js"

export const uploadRoutes = Router()

// Signed in only. Body: { size, mimeType }. The signature lets the browser upload one file to ImageKit.
uploadRoutes.post("/auth", requireAuth, limits.uploadSignature, uploadController.auth)
