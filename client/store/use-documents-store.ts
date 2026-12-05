import { create } from "zustand"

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

export const useDocumentsStore = create<DocumentsState>((set) => ({
  documents: [],
  addDocument: (doc) =>
    set((state) => ({ documents: [doc, ...state.documents] })),
  updateDocument: (id, changes) =>
    set((state) => ({
      documents: state.documents.map((d) =>
        d.id === id ? { ...d, ...changes } : d
      ),
    })),
}))
