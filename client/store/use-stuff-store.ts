import { create } from "zustand"

import { api } from "@/lib/api"

export type Category = "Electronics" | "Kitchen" | "Home" | "Vehicles" | "Other"

export type Product = {
  id: string
  name: string
  brand?: string
  category?: Category
  purchaseDate?: string // YYYY-MM-DD
  price?: number
  currency?: string // of the price, e.g. INR
  seller?: string
  warrantyEnds?: string // YYYY-MM-DD
  imageUrl?: string // set by the server only, when it has a picture
}

export type NewProduct = Omit<Product, "id" | "imageUrl">

type StuffState = {
  products: Product[]
  /** "idle" before sign in, "loading" while fetching, "ready" once the list is here. */
  status: "idle" | "loading" | "ready"
  /** Fetches the signed-in user's things from the server. */
  load: () => Promise<void>
  /** Empties the list (on sign out). */
  clear: () => void
  /** Makes sure one thing is in the list, fetching it if the list doesn't have it. Throws if it doesn't exist. */
  fetchProduct: (id: string) => Promise<void>
  addProduct: (product: NewProduct) => Promise<Product>
  updateProduct: (id: string, changes: Partial<NewProduct>) => Promise<void>
  removeProduct: (id: string) => Promise<void>
}

/** The server sends null for empty fields; the app uses undefined. */
function fromServer(card: Record<string, unknown>): Product {
  return Object.fromEntries(
    Object.entries(card).filter(([, value]) => value !== null)
  ) as Product
}

/** Sends undefined as null, so clearing a field really clears it on the server. */
function toServer(changes: Partial<NewProduct>) {
  return Object.fromEntries(
    Object.entries(changes).map(([key, value]) => [key, value ?? null])
  )
}

/** Your things, as saved on the server (warranty cards). Newest first. */
export const useStuffStore = create<StuffState>((set) => ({
  products: [],
  status: "idle",

  load: async () => {
    set({ status: "loading" })
    try {
      const { cards } = await api<{ cards: Record<string, unknown>[] }>(
        "/warranty-cards"
      )
      set({ products: cards.map(fromServer) })
    } finally {
      set({ status: "ready" })
    }
  },

  clear: () => set({ products: [], status: "idle" }),

  fetchProduct: async (id) => {
    const { card } = await api<{ card: Record<string, unknown> }>(
      `/warranty-cards/${id}`
    )
    const product = fromServer(card)
    set((state) =>
      state.products.some((p) => p.id === id)
        ? state
        : { products: [...state.products, product] }
    )
  },

  addProduct: async (product) => {
    const { card } = await api<{ card: Record<string, unknown> }>(
      "/warranty-cards",
      toServer(product)
    )
    const created = fromServer(card)
    set((state) => ({ products: [created, ...state.products] }))
    return created
  },

  updateProduct: async (id, changes) => {
    const { card } = await api<{ card: Record<string, unknown> }>(
      `/warranty-cards/${id}`,
      toServer(changes),
      "PATCH"
    )
    const updated = fromServer(card)
    set((state) => ({
      products: state.products.map((p) => (p.id === id ? updated : p)),
    }))
  },

  removeProduct: async (id) => {
    await api(`/warranty-cards/${id}`, undefined, "DELETE")
    set((state) => ({ products: state.products.filter((p) => p.id !== id) }))
  },
}))
