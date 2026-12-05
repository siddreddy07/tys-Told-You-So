"use client"

import { CoffeeSticker } from "stick-it-up"

import { Upload } from "lucide-react"
import { useRef, useState } from "react"

import { DocDrawer } from "@/components/doc-drawer"
import { EmptyState } from "@/components/empty-state"
import { FilterButton } from "@/components/filter-button"
import { ListCard } from "@/components/list-card"
import { PageHeading } from "@/components/page-heading"
import { formatDate } from "@/lib/dates"
import {
  useDocumentsStore,
  type Doc,
  type DocType,
} from "@/store/use-documents-store"
import { useStuffStore } from "@/store/use-stuff-store"

const types: { label: string; value: "All" | DocType }[] = [
  { label: "All", value: "All" },
  { label: "Invoices", value: "Invoice" },
  { label: "Warranty cards", value: "Warranty card" },
  { label: "Manuals", value: "Manual" },
  { label: "Service bills", value: "Service bill" },
]

/** One file in the list: name and type, then which thing it belongs to. */
function DocRow({
  doc: d,
  productName,
  onOpen,
}: {
  doc: Doc
  productName?: string
  onOpen?: () => void
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className="block w-full px-4 py-3 text-left transition-colors hover:bg-paper-dark/60 md:px-5"
      >
        <div className="flex items-center justify-between gap-3">
          <p className="truncate font-extrabold">{d.name}</p>
          <span className="shrink-0 rounded-full bg-paper-dark px-2.5 py-0.5 text-sm font-bold">
            {d.type}
          </span>
        </div>
        <p className="mt-0.5 truncate text-sm text-ink-soft">
          {productName ?? (
            <span className="font-bold text-ink">
              Tap to link it to a thing
            </span>
          )}
          , added {formatDate(d.addedOn)}
        </p>
      </button>
    </li>
  )
}

export default function DocumentsPage() {
  const documents = useDocumentsStore((s) => s.documents)
  const products = useStuffStore((s) => s.products)
  const [type, setType] = useState<"All" | DocType>("All")

  const [query, setQuery] = useState("")
  const [newFile, setNewFile] = useState<File>()
  const [openDoc, setOpenDoc] = useState<Doc>()
  const fileInput = useRef<HTMLInputElement>(null)
  const productName = (id?: string) => products.find((p) => p.id === id)?.name

  const q = query.trim().toLowerCase()
  const shown = documents.filter(
    (d) =>
      (type === "All" || d.type === type) &&
      `${d.name} ${productName(d.productId) ?? ""}`.toLowerCase().includes(q)
  )
  const active = types.find((t) => t.value === type)!

  return (
    // Fills the screen; only the list below scrolls.
    <div className="mx-auto box-content flex h-full max-w-6xl flex-col px-4 pt-4 md:px-6 md:pt-8">
      <div className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col">
        <PageHeading
          sticker={<CoffeeSticker size={52} peel />}
          title="Documents"
          line={
            type === "All"
              ? `${documents.length} files`
              : `${shown.length} of ${documents.length}, ${active.label.toLowerCase()}`
          }
        />

        <div className="mt-3 flex gap-2">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search file or item name"
            aria-label="Search your documents"
            className="h-11 min-w-0 flex-1 rounded-full border-2 border-line bg-white px-4 outline-none focus:border-ink"
          />
          <FilterButton options={types} value={type} onChange={setType} />
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            aria-label="Upload a document"
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-ink text-white transition-transform active:scale-95"
          >
            <Upload className="size-5" />
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="image/*,application/pdf"
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) setNewFile(file)
              e.target.value = ""
            }}
          />
        </div>

        <div className="-mx-1 mt-3 min-h-0 flex-1 overflow-y-auto px-1 pb-3">
          {shown.length > 0 ? (
            <ListCard>
              {shown.map((d) => (
                <DocRow
                  key={d.id}
                  doc={d}
                  productName={productName(d.productId)}
                  onOpen={() => setOpenDoc(d)}
                />
              ))}
            </ListCard>
          ) : (
            <EmptyState
              {...(documents.length === 0
                ? {
                    title: "No documents yet",
                    line: "Upload a bill or warranty card, so it’s here when the shop asks for it.",
                    action: {
                      label: "Upload a file",
                      onClick: () => fileInput.current?.click(),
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
        </div>
      </div>
      <DocDrawer
        file={newFile}
        doc={openDoc}
        onClose={() => {
          setNewFile(undefined)
          setOpenDoc(undefined)
        }}
      />
    </div>
  )
}
