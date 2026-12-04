import { create } from "zustand"

import { SHOW_SAMPLE_DATA } from "./sample-data"

export type DocType = "Invoice" | "Warranty card" | "Manual" | "Service bill"

export type Doc = {
  id: string
  name: string
  type: DocType
  productId?: string // empty means not linked to a product yet
  addedOn: string // YYYY-MM-DD
  url?: string // where the file can be opened (in-memory for now)
}

type DocumentsState = {
  documents: Doc[]
  addDocument: (doc: Doc) => void
  updateDocument: (id: string, changes: Partial<Doc>) => void
}

const sample: Doc[] = [
  {
    id: "d1",
    name: "sony-invoice.pdf",
    type: "Invoice",
    productId: "p1",
    addedOn: "2026-01-12",
  },
  {
    id: "d2",
    name: "macbook-receipt.pdf",
    type: "Invoice",
    productId: "p2",
    addedOn: "2025-12-16",
  },
  {
    id: "d3",
    name: "samsung-tv-warranty.jpg",
    type: "Warranty card",
    productId: "p3",
    addedOn: "2025-03-09",
  },
  {
    id: "d4",
    name: "airfryer-manual.pdf",
    type: "Manual",
    productId: "p4",
    addedOn: "2024-11-03",
  },
  {
    id: "d5",
    name: "ac-service-bill.jpg",
    type: "Service bill",
    productId: "p5",
    addedOn: "2025-10-02",
  },
  { id: "d6", name: "scan-0042.jpg", type: "Invoice", addedOn: "2026-11-30" },
]

// Sample documents until the backend is connected.
export const useDocumentsStore = create<DocumentsState>((set) => ({
  documents: SHOW_SAMPLE_DATA ? sample : [],
  addDocument: (doc) =>
    set((state) => ({ documents: [doc, ...state.documents] })),
  updateDocument: (id, changes) =>
    set((state) => ({
      documents: state.documents.map((d) =>
        d.id === id ? { ...d, ...changes } : d
      ),
    })),
}))
