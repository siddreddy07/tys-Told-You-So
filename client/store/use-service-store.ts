import { create } from "zustand"

import { SHOW_SAMPLE_DATA } from "./sample-data"

export type ServiceRecord = {
  id: string
  productId: string
  date: string // YYYY-MM-DD
  what: string // e.g. "Gas refill and cleaning"
  cost?: number
  currency?: string // of the cost, e.g. INR
}

type ServiceState = {
  records: ServiceRecord[]
  addRecord: (record: ServiceRecord) => void
  removeForProduct: (productId: string) => void
}

const sample: ServiceRecord[] = [
  {
    id: "s1",
    productId: "p5",
    date: "2025-10-02",
    what: "Gas refill and cleaning",
    cost: 2500,
  },
  {
    id: "s2",
    productId: "p5",
    date: "2024-05-11",
    what: "Yearly service",
    cost: 900,
  },
  {
    id: "s3",
    productId: "p7",
    date: "2026-11-20",
    what: "Oil change and brake check",
    cost: 650,
  },
]

// Sample repairs and services until the backend is connected.
export const useServiceStore = create<ServiceState>((set) => ({
  records: SHOW_SAMPLE_DATA ? sample : [],
  addRecord: (record) =>
    set((state) => ({ records: [record, ...state.records] })),
  removeForProduct: (productId) =>
    set((state) => ({
      records: state.records.filter((r) => r.productId !== productId),
    })),
}))
