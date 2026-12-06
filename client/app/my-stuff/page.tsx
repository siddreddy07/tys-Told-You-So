"use client"

import { Skeleton } from "boneyard-js/react"
import { useSearchParams } from "next/navigation"
import { Suspense, useState } from "react"
import { CherrySticker } from "stick-it-up"

import { EmptyState } from "@/components/empty-state"
import { FilterButton } from "@/components/filter-button"
import { ListCard } from "@/components/list-card"
import { PageHeading } from "@/components/page-heading"
import { ProductRow } from "@/components/product-row"
import { warrantyStatus, type WarrantyStatus } from "@/lib/dates"
import { useDataLoading } from "@/lib/use-data-loading"
import { cn } from "@/lib/utils"
import { useAddDrawer } from "@/store/use-add-drawer"
import { useStuffStore } from "@/store/use-stuff-store"

const filters: { label: string; value: "all" | WarrantyStatus }[] = [
  { label: "All", value: "all" },
  { label: "Covered", value: "active" },
  { label: "Ending soon", value: "soon" },
  { label: "Expired", value: "expired" },
  { label: "No warranty info", value: "unknown" },
]

export default function MyStuffPage() {
  // useSearchParams needs a Suspense boundary in a static build.
  return (
    <Suspense>
      <MyStuff />
    </Suspense>
  )
}

function MyStuff() {
  const products = useStuffStore((s) => s.products)
  const loading = useDataLoading()
  const setAddOpen = useAddDrawer((s) => s.setOpen)
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState<"all" | WarrantyStatus>(
    useSearchParams().get("filter") === "soon" ? "soon" : "all" // the home page links here
  )

  const q = query.trim().toLowerCase()
  const shown = products.filter(
    (p) =>
      (filter === "all" || warrantyStatus(p.warrantyEnds) === filter) &&
      `${p.name} ${p.brand ?? ""} ${p.seller ?? ""}`.toLowerCase().includes(q)
  )

  const active = filters.find((f) => f.value === filter)!

  return (
    // Fills the screen; only the list below scrolls.
    <div className="mx-auto box-content flex h-full max-w-6xl flex-col px-4 pt-4 md:px-6 md:pt-8">
      <div className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col">
        <PageHeading
          sticker={<CherrySticker size={52} peel />}
          title="My Stuff"
          line={
            loading
              ? " " // an empty line that keeps its height, so nothing jumps
              : filter === "all"
                ? `${products.length} things`
                : `${shown.length} of ${products.length}, ${active.label.toLowerCase()}`
          }
        />

        <div className="mt-3 flex gap-2">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, brand or store"
            aria-label="Search your things"
            className="h-11 min-w-0 flex-1 rounded-full border-2 border-line bg-white px-4 outline-none focus:border-ink"
          />
          <FilterButton options={filters} value={filter} onChange={setFilter} />
        </div>

        <div className="-mx-1 mt-3 min-h-0 flex-1 overflow-y-auto px-1 pb-3">
          <Skeleton name="my-stuff-list" loading={loading}>
            {shown.length > 0 ? (
              <ListCard>
                {shown.map((p) => (
                  <ProductRow key={p.id} product={p} />
                ))}
              </ListCard>
            ) : (
              <EmptyState
                {...(products.length === 0
                  ? {
                      title: "Nothing saved yet",
                      line: "Snap a bill and I’ll fill in the rest.",
                      action: {
                        label: "+ Add your first thing",
                        onClick: () => setAddOpen(true),
                      },
                    }
                  : {
                      title: q
                        ? `Nothing matches “${query.trim()}”`
                        : "Nothing in this filter",
                      line: "Try a different word or another filter.",
                    })}
              />
            )}
          </Skeleton>
        </div>
      </div>
    </div>
  )
}
