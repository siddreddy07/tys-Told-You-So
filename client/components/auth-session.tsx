"use client"

import { useEffect } from "react"

import { useAuthStore } from "@/store/use-auth-store"

/** Runs once when the app opens: asks the server (/auth/me) who's logged in and fills the auth store. */
export function AuthSession() {
  useEffect(() => {
    useAuthStore.getState().load()
  }, [])
  return null
}
