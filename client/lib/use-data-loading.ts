import { useEffect } from "react"
import { toast } from "sonner"

import { useAuthStore } from "@/store/use-auth-store"
import { useRemindersStore } from "@/store/use-reminders-store"
import { useStuffStore } from "@/store/use-stuff-store"

/** Loads what a page shows, once, when signed in. Nothing a page doesn't use is fetched. */
export function useEnsureLoaded({ stuff = false, reminders = false }) {
  const auth = useAuthStore((s) => s.status)

  useEffect(() => {
    if (auth !== "signed-in") return
    const things = useStuffStore.getState()
    const remind = useRemindersStore.getState()
    if (stuff && things.status === "idle") {
      things.load().catch(() => toast.error("Couldn’t load your things. Try refreshing."))
    }
    if (reminders && remind.status === "idle") {
      remind.load().catch(() => toast.error("Couldn’t load your reminders. Try refreshing."))
    }
  }, [auth, stuff, reminders])
}

/** True while we don't know yet who's signed in, or their things are still on the way. Also loads the things. */
export function useDataLoading() {
  useEnsureLoaded({ stuff: true })
  const auth = useAuthStore((s) => s.status)
  const stuff = useStuffStore((s) => s.status)
  return auth === "loading" || (auth === "signed-in" && stuff !== "ready")
}
