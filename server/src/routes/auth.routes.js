import { Router } from "express"

import * as authController from "../controllers/auth.controller.js"

export const authRoutes = Router()

authRoutes.post("/sign-up", authController.signUp)
authRoutes.post("/sign-in", authController.signIn)
authRoutes.post("/sign-out", authController.signOut)
authRoutes.get("/me", authController.me)
authRoutes.patch("/me", authController.updateMe)
