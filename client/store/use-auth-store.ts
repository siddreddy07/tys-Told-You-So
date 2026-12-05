import { create } from "zustand"

import { api } from "@/lib/api"
import { useUserStore } from "@/store/use-user-store"

export type User = {
  id: string
  email: string
  name: string
  /** Picked at random once by the server, then always the same. */
  avatarColor: string
  /** The user's own currency; null until they pick one in Settings. */
  currency: string | null
  /** Pro plan, worked out by the server from the user's Dodo subscription. */
  isPro: boolean
  /** When the paid month ends (ISO); null on Free. */
  proUntil: string | null
  /** True when Pro stops at proUntil instead of renewing. */
  proCancelled: boolean
}

type AuthState = {
  user: User | null
  /** "loading" until the first /auth/me check answers. */
  status: "loading" | "signed-in" | "signed-out"
  dialogOpen: boolean
  setDialogOpen: (open: boolean) => void
  load: () => Promise<void>
  signUp: (input: {
    name?: string
    email: string
    password: string
    currency?: string
  }) => Promise<User>
  signIn: (input: { email: string; password: string }) => Promise<User>
  signOut: () => Promise<void>
  setCurrency: (currency: string) => Promise<void>
}

/** The account name wins: copy it into the local name (localStorage) everywhere reads. */
async function syncName(user: User) {
  // Make sure localStorage has loaded first, so it can't overwrite the new name afterwards.
  await useUserStore.persist.rehydrate()
  if (user.name) useUserStore.getState().setName(user.name)
}

/** The signed-in account. The session itself lives in http-only cookies set by the server. */
export const useAuthStore = create<AuthState>()((set) => ({
  user: null,
  status: "loading",
  dialogOpen: false,
  setDialogOpen: (dialogOpen) => set({ dialogOpen }),

  load: async () => {
    try {
      const { user } = await api<{ user: User }>("/auth/me")
      await syncName(user)
      set({ user, status: "signed-in" })
    } catch {
      set({ user: null, status: "signed-out" })
    }
  },

  signUp: async (input) => {
    const { user } = await api<{ user: User }>("/auth/sign-up", input)
    await syncName(user)
    set({ user, status: "signed-in", dialogOpen: false })
    return user
  },

  signIn: async (input) => {
    const { user } = await api<{ user: User }>("/auth/sign-in", input)
    await syncName(user)
    set({ user, status: "signed-in", dialogOpen: false })
    return user
  },

  signOut: async () => {
    await api("/auth/sign-out", {})
    set({ user: null, status: "signed-out" })
  },

  setCurrency: async (currency) => {
    const { user } = await api<{ user: User }>(
      "/auth/me",
      { currency },
      "PATCH"
    )
    set({ user })
  },
}))
