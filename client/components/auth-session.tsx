"use client"

import { useEffect } from "react"

// Registers every captured skeleton (from `npx boneyard-js build`) in the browser.
import "@/bones/registry"
import { toast } from "sonner"

import { useAuthStore } from "@/store/use-auth-store"
import { useDocumentsStore } from "@/store/use-documents-store"
import { useRemindersStore } from "@/store/use-reminders-store"
import { useStuffStore } from "@/store/use-stuff-store"

/**
 * Runs once when the app opens: asks the server (/auth/me) who's logged in.
 * Then loads their things and reminders on sign in, and empties everything on sign out.
 */
export function AuthSession() {
  const status = useAuthStore((s) => s.status)

  useEffect(() => {
    useAuthStore.getState().load()
  }, [])

  useEffect(() => {
    if (status === "signed-in") {
      useStuffStore
        .getState()
        .load()
        .catch(() => toast.error("Couldn’t load your things. Try refreshing."))
      useRemindersStore
        .getState()
        .load()
        .catch(() =>
          toast.error("Couldn’t load your reminders. Try refreshing.")
        )
    }
    if (status === "signed-out") {
      useStuffStore.getState().clear()
      useDocumentsStore.getState().clear()
      useRemindersStore.getState().clear()
    }
  }, [status])

  return null
}
