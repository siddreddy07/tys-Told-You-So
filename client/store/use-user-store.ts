import { create } from "zustand"
import { persist } from "zustand/middleware"

type UserState = {
  name: string // "" until the user types one
  setName: (name: string) => void
}

export const ANONYMOUS = "Anonymous"

// Saved in this browser's localStorage until sign-in exists.
// skipHydration keeps the first render equal to the server's; the Navbar rehydrates on mount.
export const useUserStore = create<UserState>()(
  persist(
    (set) => ({
      name: "",
      setName: (name) => {
        const clean = name.trim().slice(0, 30)
        set({ name: clean })
        // An empty name means "forget me": remove it from localStorage too.
        if (!clean) useUserStore.persist.clearStorage()
      },
    }),
    { name: "tys-user", skipHydration: true }
  )
)
