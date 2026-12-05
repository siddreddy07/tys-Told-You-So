"use client"

import { CoffeeSticker } from "stick-it-up"

import { Skeleton } from "boneyard-js/react"
import {
  ExternalLink,
  FileText,
  ImageIcon,
  Loader2,
  Trash2,
  Upload,
} from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"

import { DocDrawer } from "@/components/doc-drawer"
import { EmptyState } from "@/components/empty-state"
import { FilterButton } from "@/components/filter-button"
import { ListCard } from "@/components/list-card"
import { PageHeading } from "@/components/page-heading"
import { formatDate } from "@/lib/dates"
import { cn } from "@/lib/utils"
import { useDocumentsStore, type Doc } from "@/store/use-documents-store"
import { useAuthStore } from "@/store/use-auth-store"
import { useStuffStore } from "@/store/use-stuff-store"

type Linked = "all" | "linked" | "unlinked"

const filters: { label: string; value: Linked }[] = [
  { label: "All", value: "all" },
  { label: "Linked to a thing", value: "linked" },
  { label: "Not linked yet", value: "unlinked" },
]

const isPdf = (name: string) => name.toLowerCase().endsWith(".pdf")

/**
 * One bill: a PDF or image tile, its name, the thing it belongs to, when it was added,
 * and Open. The whole row opens the drawer through a full-size button laid over it;
 * that button is left out of the skeleton (data-no-bone), so the bones follow the content.
 */
function DocRow({
  doc: d,
  productName,
  onOpen,
}: {
  doc: Doc
  productName?: string
  onOpen: () => void
}) {
  const pdf = isPdf(d.name)
  const removeBill = useDocumentsStore((s) => s.removeBill)
  // Delete takes two taps: the bin, then "Delete?".
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)

  async function remove() {
    if (!confirming) {
      setConfirming(true)
      return
    }
    setDeleting(true)
    try {
      await removeBill(d.id)
      // Named by its thing ("Bosch washing machine bill deleted"), which reads better than a file name.
      toast.success(
        productName ? `${productName} bill deleted` : "Bill deleted"
      )
    } catch (error) {
      toast.error(`Couldn’t delete it. ${(error as Error).message}`)
      setDeleting(false)
      setConfirming(false)
    }
  }
  return (
    <li
      className={cn(
        "relative flex items-center gap-3 px-3 py-3 transition-[background-color,opacity] hover:bg-paper-dark/40 md:px-4",
        deleting && "pointer-events-none opacity-50"
      )}
    >
      <button
        type="button"
        data-no-bone
        onClick={onOpen}
        aria-label={`${d.name}: link it or see details`}
        className="absolute inset-0 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink"
      />
      <div
        className={cn(
          "grid size-11 shrink-0 place-items-center rounded-2xl",
          pdf ? "bg-pink-soft text-[#9b2c4b]" : "bg-mint-soft text-[#1f6b3f]"
        )}
      >
        {pdf ? (
          <FileText className="size-5" />
        ) : (
          <ImageIcon className="size-5" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate font-extrabold">{d.name}</p>
        <div className="mt-1 flex min-w-0 items-center gap-2 text-sm">
          {productName ? (
            <span className="truncate rounded-full bg-butter-soft px-2.5 py-0.5 font-bold text-[#7a5600]">
              {productName}
            </span>
          ) : (
            <span className="shrink-0 rounded-full bg-pink-soft px-2.5 py-0.5 font-bold text-[#9b2c4b]">
              Not linked yet
            </span>
          )}
          <span className="shrink-0 text-ink-soft">
            {formatDate(d.addedOn)}
          </span>
        </div>
      </div>

      {d.url && (
        // Above the row's button, so it opens the file instead of the drawer.
        <a
          href={d.url}
          target="_blank"
          rel="noreferrer"
          aria-label={`Open ${d.name}`}
          className="relative z-10 flex h-9 shrink-0 items-center gap-1.5 rounded-full border-2 border-line bg-white px-3 text-sm font-bold transition-colors hover:bg-paper-dark"
        >
          <ExternalLink className="size-4" />
          <span className="hidden sm:inline">Open</span>
        </a>
      )}

      {/* Also above the row's button. Leaving it un-confirms. */}
      <button
        type="button"
        onClick={remove}
        onBlur={() => !deleting && setConfirming(false)}
        disabled={deleting}
        aria-label={confirming ? `Yes, delete ${d.name}` : `Delete ${d.name}`}
        className={cn(
          "relative z-10 flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full text-sm font-bold transition-colors",
          confirming
            ? "bg-[#b42330] px-3 text-white"
            : "w-9 text-ink-soft hover:bg-pink-soft hover:text-[#b42330]"
        )}
      >
        {deleting ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <Trash2 className="size-4" />
        )}
        {confirming && (deleting ? "Deleting…" : "Delete?")}
      </button>
    </li>
  )
}

export default function DocumentsPage() {
  const documents = useDocumentsStore((s) => s.documents)
  const total = useDocumentsStore((s) => s.total)
  const docsStatus = useDocumentsStore((s) => s.status)
  const refreshing = useDocumentsStore((s) => s.refreshing)
  const loadingMore = useDocumentsStore((s) => s.loadingMore)
  const authStatus = useAuthStore((s) => s.status)
  // Waiting for who's signed in, or for their bills from the server.
  const loading =
    authStatus === "loading" ||
    (authStatus === "signed-in" && docsStatus !== "ready")
  const products = useStuffStore((s) => s.products)
  const [linked, setLinked] = useState<Linked>("all")

  const [query, setQuery] = useState("")
  const [newFile, setNewFile] = useState<File>()
  const [openDoc, setOpenDoc] = useState<Doc>()
  const fileInput = useRef<HTMLInputElement>(null)
  const productName = (id?: string) => products.find((p) => p.id === id)?.name

  const q = query.trim()
  const filtered = q !== "" || linked !== "all"
  const count = `${total} ${total === 1 ? "bill" : "bills"}`

  // The server does the searching: no search means the newest bills, 10 at a time.
  // It asks a moment after they stop typing; a filter change asks straight away.
  useEffect(() => {
    if (authStatus !== "signed-in") return
    const timer = setTimeout(
      () =>
        useDocumentsStore
          .getState()
          .load({ q, linked })
          .catch(() => toast.error("Couldn’t load your bills. Try again.")),
      q ? 300 : 0
    )
    return () => clearTimeout(timer)
  }, [authStatus, q, linked])

  function loadMore() {
    useDocumentsStore
      .getState()
      .loadMore()
      .catch(() => toast.error("Couldn’t load more bills. Try again."))
  }

  return (
    // Fills the screen; only the list below scrolls.
    <div className="mx-auto box-content flex h-full max-w-6xl flex-col px-4 pt-4 md:px-6 md:pt-8">
      <div className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col">
        <PageHeading
          sticker={<CoffeeSticker size={52} peel />}
          title="Documents"
          line={
            loading
              ? " " // an empty line that keeps its height, so nothing jumps
              : filtered
                ? `${total} found`
                : count
          }
        />

        <div className="mt-3 flex gap-2">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search bill or thing name"
            aria-label="Search your bills"
            className="h-11 min-w-0 flex-1 rounded-full border-2 border-line bg-white px-4 outline-none focus:border-ink"
          />
          <FilterButton options={filters} value={linked} onChange={setLinked} />
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            aria-label="Upload a bill"
            className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-ink px-3 font-bold text-white transition-transform active:scale-95 sm:px-4"
          >
            <Upload className="size-5" />
            <span className="hidden sm:inline">Upload bill</span>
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
          {/* Bones captured from the real list (npx boneyard-js build). */}
          <Skeleton
            name="documents-list"
            loading={loading}
            snapshotConfig={{ excludeSelectors: ["[data-no-bone]"] }}
          >
            {documents.length > 0 ? (
              <div
                className={cn("transition-opacity", refreshing && "opacity-60")}
              >
                <ListCard>
                  {documents.map((d) => (
                    <DocRow
                      key={d.id}
                      doc={d}
                      productName={d.productName ?? productName(d.productId)}
                      onOpen={() => setOpenDoc(d)}
                    />
                  ))}
                </ListCard>
                {documents.length < total && (
                  <button
                    type="button"
                    onClick={loadMore}
                    disabled={loadingMore}
                    className="mx-auto mt-3 flex h-10 items-center gap-2 rounded-full border-2 border-line bg-white px-5 text-sm font-bold hover:bg-paper-dark disabled:hover:bg-white"
                  >
                    {loadingMore && <Loader2 className="size-4 animate-spin" />}
                    {loadingMore
                      ? "Loading…"
                      : `Load more (${total - documents.length} left)`}
                  </button>
                )}
              </div>
            ) : (
              <EmptyState
                {...(!filtered
                  ? {
                      title: "No bills yet",
                      line: "Upload a bill, so it’s here when the shop asks for it.",
                      action: {
                        label: "Upload a bill",
                        onClick: () => fileInput.current?.click(),
                      },
                    }
                  : {
                      title: q
                        ? `Nothing matches “${q}”`
                        : linked === "unlinked"
                          ? "Every bill is linked to a thing"
                          : "Nothing in this filter",
                      line: "Try a different word or another filter.",
                    })}
              />
            )}
          </Skeleton>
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
