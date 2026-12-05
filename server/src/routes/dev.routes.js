import { Router } from "express"

import * as devController from "../controllers/dev.controller.js"
import { requireAuth } from "../middleware/require-auth.js"

// Development only (index.js skips it in production): email previews in the browser.
export const devRoutes = Router()

devRoutes.use(requireAuth)

devRoutes.get("/emails/pro", devController.proEmail)
devRoutes.get("/emails/reminder", devController.reminderEmail)
