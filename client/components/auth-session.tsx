"use client"

import { useEffect } from "react"

// Registers every captured skeleton (from `npx boneyard-js build`) in the browser.
import "@/bones/registry"
import { useAuthStore } from "@/store/use-auth-store"
import { useDocumentsStore } from "@/store/use-documents-store"
import { useRemindersStore } from "@/store/use-reminders-store"
import { useStuffStore } from "@/store/use-stuff-store"

/**
 * Runs once when the app opens: asks the server (/auth/me) who's logged in.
 * Empties everything on sign out. The lists themselves are loaded by the pages that use them
 * (see useEnsureLoaded), not here.
 */
export function AuthSession() {
  const status = useAuthStore((s) => s.status)

  useEffect(() => {
    useAuthStore.getState().load()
  }, [])

  useEffect(() => {
    if (status === "signed-out") {
      useStuffStore.getState().clear()
      useDocumentsStore.getState().clear()
      useRemindersStore.getState().clear()
    }
  }, [status])

  return null
}
