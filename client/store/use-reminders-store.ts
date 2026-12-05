import { create } from "zustand"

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

export const useRemindersStore = create<RemindersState>((set) => ({
  reminders: [],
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
