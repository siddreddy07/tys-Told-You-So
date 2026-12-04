import { create } from "zustand"

type AddDrawerState = {
  open: boolean
  setOpen: (open: boolean) => void
}

/** Whether the "Add a thing" drawer is open. Any + Add button can open it. */
export const useAddDrawer = create<AddDrawerState>((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}))
