import { create } from "zustand"

import { SHOW_SAMPLE_DATA } from "./sample-data"

export type Reminder = {
  id: string
  productId?: string // empty for a general reminder
  title: string
  kind: "warranty" | "service"
  due: string // YYYY-MM-DD
  done: boolean
  paused?: boolean // stays in the list, but no nudges until resumed
}

type RemindersState = {
  reminders: Reminder[]
  toggleDone: (id: string) => void
  addReminder: (reminder: Reminder) => void
  togglePause: (id: string) => void
  removeForProduct: (productId: string) => void
}

const sample: Reminder[] = [
  {
    id: "r1",
    productId: "p2",
    title: "MacBook Air warranty ends",
    kind: "warranty",
    due: "2026-12-16",
    done: false,
  },
  {
    id: "r2",
    productId: "p5",
    title: "Service the Daikin AC",
    kind: "service",
    due: "2026-12-11",
    done: false,
  },
  {
    id: "r3",
    productId: "p4",
    title: "Air fryer warranty ends",
    kind: "warranty",
    due: "2026-12-28",
    done: false,
  },
  {
    id: "r4",
    productId: "p3",
    title: "Samsung TV warranty ends",
    kind: "warranty",
    due: "2027-03-08",
    done: false,
  },
  {
    id: "r5",
    productId: "p7",
    title: "Activa yearly service",
    kind: "service",
    due: "2026-11-20",
    done: true,
  },
]

// Sample reminders until the backend is connected.
export const useRemindersStore = create<RemindersState>((set) => ({
  reminders: SHOW_SAMPLE_DATA ? sample : [],
  addReminder: (reminder) =>
    set((state) => ({ reminders: [...state.reminders, reminder] })),
  togglePause: (id) =>
    set((state) => ({
      reminders: state.reminders.map((r) =>
        r.id === id ? { ...r, paused: !r.paused } : r
      ),
    })),
  removeForProduct: (productId) =>
    set((state) => ({
      reminders: state.reminders.filter((r) => r.productId !== productId),
    })),
  toggleDone: (id) =>
    set((state) => ({
      reminders: state.reminders.map((r) =>
        r.id === id ? { ...r, done: !r.done } : r
      ),
    })),
}))
