import { useAuthStore } from "@/store/use-auth-store"
import { useStuffStore } from "@/store/use-stuff-store"

/** True while we don't know yet who's signed in, or their things are still on the way. */
export function useDataLoading() {
  const auth = useAuthStore((s) => s.status)
  const stuff = useStuffStore((s) => s.status)
  return auth === "loading" || (auth === "signed-in" && stuff !== "ready")
}
