import { Router } from "express"

import * as billingController from "../controllers/billing.controller.js"
import { limits } from "../lib/rate-limit.js"
import { requireAuth } from "../middleware/require-auth.js"

// The app's routes: signed in only.
export const billingRoutes = Router()

billingRoutes.use(requireAuth, limits.writes)

billingRoutes.post("/checkout", limits.checkout, billingController.checkout)
billingRoutes.post("/confirm", billingController.confirm)
billingRoutes.post("/cancel", billingController.cancel)

// Dodo's route: no sign-in (Dodo proves itself with a signature). Mounted in index.js
// before express.json(), because the signature is checked on the body exactly as sent.
export const billingWebhook = billingController.webhook
