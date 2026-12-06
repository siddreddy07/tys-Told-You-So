import { Router } from "express"

import * as authController from "../controllers/auth.controller.js"
import { limits } from "../lib/rate-limit.js"

export const authRoutes = Router()

authRoutes.post("/sign-up", limits.signUp, authController.signUp)
authRoutes.post("/sign-in", limits.signIn, limits.signInEmail, authController.signIn)
authRoutes.post("/sign-out", authController.signOut)
authRoutes.get("/me", authController.me)
authRoutes.patch("/me", authController.updateMe)
