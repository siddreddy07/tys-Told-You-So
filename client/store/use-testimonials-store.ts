import { create } from "zustand"

import { api } from "@/lib/api"

/** A testimonial as everyone sees it: no one's account, just the first name and the words. */
export type Testimonial = {
  id: string
  name: string
  avatarColor: string
  description: string
}

type TestimonialsState = {
  testimonials: Testimonial[]
  total: number
  status: "idle" | "loading" | "ready" | "error"
  /** Loads the newest 20 and the total, the first time only. */
  load: () => Promise<void>
  /** After the signed-in person posts theirs: it goes first, and the total goes up. */
  add: (testimonial: Testimonial) => void
}

export const useTestimonialsStore = create<TestimonialsState>((set, get) => ({
  testimonials: [],
  total: 0,
  status: "idle",

  load: async () => {
    if (get().status === "loading" || get().status === "ready") return
    set({ status: "loading" })
    try {
      const r = await api<{ testimonials: Testimonial[]; total: number }>("/testimonials")
      set({ testimonials: r.testimonials, total: r.total, status: "ready" })
    } catch {
      set({ status: "error" })
    }
  },

  add: (testimonial) =>
    set((s) => ({ testimonials: [testimonial, ...s.testimonials].slice(0, 20), total: s.total + 1 })),
}))
