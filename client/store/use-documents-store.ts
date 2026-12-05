import { create } from "zustand"

import { api } from "@/lib/api"
import { uploadFile } from "@/lib/upload-file"

export type DocType = "Invoice" | "Warranty card" | "Manual" | "Service bill"

export type Doc = {
  id: string
  name: string
  type: DocType
  productId?: string // the warranty card it belongs to; empty means not linked yet
  productName?: string // that card's name
  addedOn: string // YYYY-MM-DD
  url?: string // where the file can be opened (ImageKit)
}

/** A bill as the server sends it. */
type ServerBill = {
  id: string
  name: string
  url: string
  warrantyCardId: string | null
  cardName?: string | null // sent by the list; not by create or update
  createdAt: string
}

/** The thing a bill is linked to, as the picker gives it. */
type LinkedThing = { id: string; name: string }

/** Bills are the only documents for now. */
function fromServer(bill: ServerBill, thing?: LinkedThing | null): Doc {
  return {
    id: bill.id,
    name: bill.name,
    type: "Invoice",
    productId: bill.warrantyCardId ?? undefined,
    productName: thing?.name ?? bill.cardName ?? undefined,
    addedOn: bill.createdAt.slice(0, 10),
    url: bill.url,
  }
}

/** What the Documents list is showing: a search and a linked filter, asked of the server. */
export type DocFilters = { q: string; linked: "all" | "linked" | "unlinked" }

const PAGE = 10

/** Bumped on every new search, so an answer to an older one is ignored. */
let latestRequest = 0

function billsPath(filters: DocFilters, offset: number) {
  const params = new URLSearchParams({
    limit: String(PAGE),
    offset: String(offset),
  })
  if (filters.q.trim()) params.set("q", filters.q.trim())
  if (filters.linked !== "all") params.set("linked", filters.linked)
  return `/bills?${params}`
}

/** The bill of one thing (at most one), straight from the server; not kept in the list. */
export async function fetchBillsFor(productId: string, productName: string) {
  const { bills } = await api<{ bills: ServerBill[] }>(
    `/bills?warrantyCardId=${productId}&limit=1`
  )
  return bills.map((bill) =>
    fromServer(bill, { id: productId, name: productName })
  )
}

type DocumentsState = {
  documents: Doc[]
  total: number // how many match on the server, for "Load more"
  filters: DocFilters
  /** loading: the first page is on its way (skeleton). ready: shown; refreshing: a new search is on its way. */
  status: "idle" | "loading" | "ready"
  refreshing: boolean
  loadingMore: boolean
  /** The newest 10 bills matching the filters, from the server. */
  load: (filters?: DocFilters) => Promise<void>
  /** The next 10 for the same filters. */
  loadMore: () => Promise<void>
  clear: () => void
  /** A bill already saved on the server elsewhere (the Add drawer), shown right away. */
  addDocument: (doc: Doc) => void
  /**
   * Uploads the file to ImageKit, then saves the bill on the server with its warranty card's id,
   * so the two are linked. No thing means "not linked yet".
   */
  uploadBill: (
    file: File,
    thing: LinkedThing | null,
    onProgress?: (percent: number) => void
  ) => Promise<Doc>
  /** Links the bill to another warranty card, or unlinks it (null). */
  linkBill: (id: string, thing: LinkedThing | null) => Promise<void>
  /** Deletes the bill on the server: its row, then its file on ImageKit. */
  removeBill: (id: string) => Promise<void>
}

export const useDocumentsStore = create<DocumentsState>((set, get) => ({
  documents: [],
  total: 0,
  filters: { q: "", linked: "all" },
  status: "idle",
  refreshing: false,
  loadingMore: false,

  load: async (filters = get().filters) => {
    const request = ++latestRequest
    set((state) =>
      state.status === "ready"
        ? { filters, refreshing: true }
        : { filters, status: "loading" }
    )
    try {
      const { bills, total } = await api<{
        bills: ServerBill[]
        total: number
      }>(billsPath(filters, 0))
      if (request !== latestRequest) return
      set({ documents: bills.map((bill) => fromServer(bill)), total })
    } finally {
      if (request === latestRequest) set({ status: "ready", refreshing: false })
    }
  },

  loadMore: async () => {
    const { filters, documents, loadingMore } = get()
    if (loadingMore) return
    const request = latestRequest
    set({ loadingMore: true })
    try {
      const { bills, total } = await api<{
        bills: ServerBill[]
        total: number
      }>(billsPath(filters, documents.length))
      if (request !== latestRequest) return
      set((state) => ({
        documents: [
          ...state.documents,
          ...bills.map((bill) => fromServer(bill)),
        ],
        total,
      }))
    } finally {
      set({ loadingMore: false })
    }
  },

  clear: () => {
    latestRequest++
    set({
      documents: [],
      total: 0,
      filters: { q: "", linked: "all" },
      status: "idle",
      refreshing: false,
      loadingMore: false,
    })
  },

  addDocument: (doc) =>
    set((state) => ({
      documents: [doc, ...state.documents],
      total: state.total + 1,
    })),

  uploadBill: async (file, thing, onProgress) => {
    const uploaded = await uploadFile(file, onProgress)
    const { bill } = await api<{ bill: ServerBill }>("/bills", {
      ...uploaded,
      warrantyCardId: thing?.id ?? null,
    })
    const doc = fromServer(bill, thing)
    set((state) => ({
      documents: [doc, ...state.documents],
      total: state.total + 1,
    }))
    return doc
  },

  linkBill: async (id, thing) => {
    const { bill } = await api<{ bill: ServerBill }>(
      `/bills/${id}`,
      { warrantyCardId: thing?.id ?? null },
      "PATCH"
    )
    set((state) => ({
      documents: state.documents.map((d) =>
        d.id === id ? fromServer(bill, thing) : d
      ),
    }))
  },

  removeBill: async (id) => {
    await api(`/bills/${id}`, undefined, "DELETE")
    set((state) => ({
      documents: state.documents.filter((d) => d.id !== id),
      total: Math.max(0, state.total - 1),
    }))
  },
}))
