import { create } from "zustand"

import { api } from "@/lib/api"

/** The few totals shown to visitors on the home page. */
export type HomeStats = {
  people: number
  active: number
  things: number
  reminders: number
}

type StatsState = {
  stats: HomeStats | null
  status: "idle" | "loading" | "ready" | "error"
  /** Loads the totals, the first time only. */
  load: () => Promise<void>
}

export const useStatsStore = create<StatsState>((set, get) => ({
  stats: null,
  status: "idle",

  load: async () => {
    if (get().status === "loading" || get().status === "ready") return
    set({ status: "loading" })
    try {
      set({ stats: await api<HomeStats>("/stats"), status: "ready" })
    } catch {
      set({ status: "error" })
    }
  },
}))
