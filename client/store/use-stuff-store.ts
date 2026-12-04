import { create } from "zustand"

import { SHOW_SAMPLE_DATA } from "./sample-data"

export type Category = "Electronics" | "Kitchen" | "Home" | "Vehicles" | "Other"

export type Product = {
  id: string
  name: string
  brand?: string
  category?: Category
  purchaseDate?: string // YYYY-MM-DD
  price?: number
  seller?: string
  warrantyEnds?: string // YYYY-MM-DD
}

type StuffState = {
  products: Product[]
  addProduct: (product: Product) => void
  updateProduct: (id: string, changes: Partial<Product>) => void
  removeProduct: (id: string) => void
}

const sample: Product[] = [
  {
    id: "p1",
    name: "Sony WH-1000XM5",
    brand: "Sony",
    category: "Electronics",
    purchaseDate: "2026-01-12",
    price: 29990,
    seller: "Amazon",
    warrantyEnds: "2027-01-12",
  },
  {
    id: "p2",
    name: "MacBook Air 13″",
    brand: "Apple",
    category: "Electronics",
    purchaseDate: "2025-12-16",
    price: 114900,
    seller: "Apple Store",
    warrantyEnds: "2026-12-16",
  },
  {
    id: "p3",
    name: "Samsung 55″ TV",
    brand: "Samsung",
    category: "Electronics",
    purchaseDate: "2025-03-08",
    price: 54990,
    seller: "Croma",
    warrantyEnds: "2027-03-08",
  },
  {
    id: "p4",
    name: "Philips air fryer",
    brand: "Philips",
    category: "Kitchen",
    purchaseDate: "2024-11-02",
    price: 8999,
    seller: "Flipkart",
    warrantyEnds: "2026-12-28",
  },
  {
    id: "p5",
    name: "Daikin split AC",
    brand: "Daikin",
    category: "Home",
    purchaseDate: "2023-04-20",
    price: 42500,
    seller: "Reliance Digital",
    warrantyEnds: "2028-04-20",
  },
  {
    id: "p6",
    name: "Bosch washing machine",
    brand: "Bosch",
    category: "Home",
    purchaseDate: "2022-06-14",
    seller: "Vijay Sales",
    warrantyEnds: "2024-06-14",
  },
  {
    id: "p7",
    name: "Honda Activa",
    brand: "Honda",
    category: "Vehicles",
    purchaseDate: "2021-08-09",
    price: 74000,
    warrantyEnds: "2026-08-09",
  },
  {
    id: "p8",
    name: "Prestige mixer grinder",
    brand: "Prestige",
    category: "Kitchen",
  },
]

// Sample products until the backend is connected. Newest first.
export const useStuffStore = create<StuffState>((set) => ({
  products: SHOW_SAMPLE_DATA ? sample : [],
  addProduct: (product) =>
    set((state) => ({ products: [product, ...state.products] })),
  updateProduct: (id, changes) =>
    set((state) => ({
      products: state.products.map((p) =>
        p.id === id ? { ...p, ...changes } : p
      ),
    })),
  removeProduct: (id) =>
    set((state) => ({ products: state.products.filter((p) => p.id !== id) })),
}))
