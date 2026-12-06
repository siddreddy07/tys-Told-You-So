import { create } from "zustand"

import { api } from "@/lib/api"

export type Reminder = {
  id: string
  productId?: string // empty for a general reminder
  title: string
  kind: "warranty" | "service" // "warranty" ones are made by the server with each thing
  due: string // YYYY-MM-DD
  done: boolean
  paused?: boolean // stays in the list, but no nudges until resumed
  createdAt: string // when it was made
}

/** A reminder as the server sends it. */
type ServerReminder = {
  id: string
  warrantyCardId: string | null
  title: string
  kind: "warranty" | "service"
  due: string
  done: boolean
  paused: boolean
  createdAt: string
}

function fromServer(r: ServerReminder): Reminder {
  return {
    id: r.id,
    productId: r.warrantyCardId ?? undefined,
    title: r.title,
    kind: r.kind,
    due: r.due,
    done: r.done,
    paused: r.paused,
    createdAt: r.createdAt,
  }
}

type RemindersState = {
  reminders: Reminder[]
  status: "idle" | "loading" | "ready"
  /** Loads the user's reminders from the server, soonest first (up to 50). */
  load: () => Promise<void>
  clear: () => void
  /** Saves a new reminder on the server. */
  addReminder: (reminder: {
    title: string
    due: string
    productId?: string
  }) => Promise<void>
  /** Changes the title and/or date of one of your own reminders. */
  updateReminder: (id: string, changes: { title?: string; due?: string }) => Promise<void>
  /** Deletes one of your own reminders. */
  deleteReminder: (id: string) => Promise<void>
  toggleDone: (id: string) => Promise<void>
  togglePause: (id: string) => Promise<void>
  /** After a thing is deleted: the server already removed its reminders. */
  removeForProduct: (productId: string) => void
}

/** Saves one change on the server and puts the server's answer in the list. */
async function patch(
  id: string,
  changes: Partial<Pick<Reminder, "done" | "paused" | "title" | "due">>,
  set: (fn: (state: RemindersState) => Partial<RemindersState>) => void
) {
  const { reminder } = await api<{ reminder: ServerReminder }>(
    `/reminders/${id}`,
    changes,
    "PATCH"
  )
  set((state) => ({
    reminders: state.reminders.map((r) =>
      r.id === id ? fromServer(reminder) : r
    ),
  }))
}

export const useRemindersStore = create<RemindersState>((set, get) => ({
  reminders: [],
  status: "idle",

  load: async () => {
    if (get().status === "idle") set({ status: "loading" })
    try {
      const { reminders } = await api<{ reminders: ServerReminder[] }>(
        "/reminders?limit=50"
      )
      set({ reminders: reminders.map(fromServer) })
    } finally {
      set({ status: "ready" })
    }
  },

  clear: () => set({ reminders: [], status: "idle" }),

  addReminder: async ({ title, due, productId }) => {
    const { reminder } = await api<{ reminder: ServerReminder }>(
      "/reminders",
      { title, due, warrantyCardId: productId ?? null }
    )
    set((state) => ({ reminders: [...state.reminders, fromServer(reminder)] }))
  },

  updateReminder: (id, changes) => patch(id, changes, set),

  deleteReminder: async (id) => {
    await api(`/reminders/${id}`, undefined, "DELETE")
    set((state) => ({ reminders: state.reminders.filter((r) => r.id !== id) }))
  },

  toggleDone: async (id) => {
    const current = get().reminders.find((r) => r.id === id)
    if (current) await patch(id, { done: !current.done }, set)
  },

  togglePause: async (id) => {
    const current = get().reminders.find((r) => r.id === id)
    if (current) await patch(id, { paused: !current.paused }, set)
  },

  removeForProduct: (productId) =>
    set((state) => ({
      reminders: state.reminders.filter((r) => r.productId !== productId),
    })),
}))
