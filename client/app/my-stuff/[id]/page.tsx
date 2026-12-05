"use client"

import { Skeleton } from "boneyard-js/react"
import Link from "next/link"
import { Loader2, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { useParams, useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { CoffeeSticker } from "stick-it-up"

import { EditProduct } from "@/components/edit-product"
import { EmptyState } from "@/components/empty-state"
import { ServiceHistory } from "@/components/service-history"
import { StatusBadge } from "@/components/status-badge"
import { formatMoney } from "@/lib/currencies"
import { daysUntil, formatDate, warrantyStatus } from "@/lib/dates"
import { useDataLoading } from "@/lib/use-data-loading"
import {
  fetchBillsFor,
  useDocumentsStore,
  type Doc,
} from "@/store/use-documents-store"
import { useRemindersStore } from "@/store/use-reminders-store"
import { useAuthStore } from "@/store/use-auth-store"
import { useStuffStore, type Product } from "@/store/use-stuff-store"

function WarrantyLine({ ends }: { ends?: string }) {
  if (!ends) return <>No warranty info yet. Use Edit to add the end date.</>
  const days = daysUntil(ends)
  if (days < 0) return <>The warranty ended on {formatDate(ends)}.</>
  return (
    <>
      Covered until <span className="font-extrabold">{formatDate(ends)}</span>
      {days <= 60 ? `, only ${days} days left.` : "."}
    </>
  )
}

export default function ProductPage() {
  const { id } = useParams<{ id: string }>()

  const product = useStuffStore((s) => s.products.find((p) => p.id === id))
  const listLoading = useDataLoading()
  const signedIn = useAuthStore((s) => s.status === "signed-in")

  // Not in the list (it only holds the newest few)? Fetch this one thing.
  const [missing, setMissing] = useState(false)
  useEffect(() => {
    if (!signedIn || listLoading || product || missing) return
    useStuffStore
      .getState()
      .fetchProduct(id)
      .catch(() => setMissing(true))
  }, [signedIn, listLoading, product, missing, id])
  const loading = listLoading || (signedIn && !product && !missing)

  // The real page's shape stays in place while it loads (bones captured from it).
  return (
    <Skeleton name="product" loading={loading}>
      {product ? (
        <ProductDetails product={product} />
      ) : (
        <div className="mx-auto box-content max-w-6xl px-4 pt-4 md:px-6 md:pt-8">
          <div className="mx-auto max-w-3xl">
            <EmptyState
              title="We couldn’t find that"
              line="It may have been deleted."
            />
            <Link
              href="/my-stuff"
              className="mt-4 inline-block font-bold underline underline-offset-4"
            >
              Back to My Stuff
            </Link>
          </div>
        </div>
      )}
    </Skeleton>
  )
}

/** One thing: its warranty, details, documents and repairs, with Edit and Delete. */
function ProductDetails({ product }: { product: Product }) {
  const router = useRouter()
  const removeProduct = useStuffStore((s) => s.removeProduct)
  // This thing's bill, from the server (undefined while it loads).
  const [docs, setDocs] = useState<Doc[]>()
  const uploadBill = useDocumentsStore((s) => s.uploadBill)
  const removeBill = useDocumentsStore((s) => s.removeBill)
  // Deleting the bill takes two taps: the bin, then "Delete?".
  const [confirmBill, setConfirmBill] = useState(false)
  const [deletingBill, setDeletingBill] = useState(false)
  // Attaching a bill: null when idle, else the upload's progress (0–100) once it starts.
  const [attaching, setAttaching] = useState<{ progress?: number } | null>(null)
  const removeReminders = useRemindersStore((s) => s.removeForProduct)

  const fileInput = useRef<HTMLInputElement>(null)
  const [editing, setEditing] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    let current = true
    fetchBillsFor(product.id, product.name)
      .then((found) => current && setDocs(found))
      .catch(() => {
        if (!current) return
        setDocs([])
        toast.error("Couldn’t load the bill. Try refreshing.")
      })
    return () => {
      current = false
    }
  }, [product.id, product.name])
  const details = [
    { label: "Brand", value: product.brand },
    {
      label: "Bought on",
      value: product.purchaseDate && formatDate(product.purchaseDate),
    },
    { label: "Bought from", value: product.seller },
    {
      label: "Price",
      value:
        product.price !== undefined
          ? formatMoney(product.price, product.currency)
          : undefined,
    },
  ]

  /** Uploads the bill and saves it on the server, linked to this thing's warranty card. */
  async function attachBill(file: File) {
    if (!product) return
    setAttaching({})
    try {
      const doc = await uploadBill(
        file,
        { id: product.id, name: product.name },
        (progress) => setAttaching({ progress })
      )
      setDocs([doc])
      toast.success("Bill attached")
    } catch (error) {
      toast.error(`Couldn’t attach the bill. ${(error as Error).message}`)
    } finally {
      setAttaching(null)
    }
  }

  /** Deletes the bill on the server (row and ImageKit file); Attach comes back after. */
  async function deleteBill(doc: Doc) {
    if (!confirmBill) {
      setConfirmBill(true)
      return
    }
    setDeletingBill(true)
    try {
      await removeBill(doc.id)
      setDocs([])
      toast.success(`${product.name} bill deleted`)
    } catch (error) {
      toast.error(`Couldn’t delete the bill. ${(error as Error).message}`)
    } finally {
      setDeletingBill(false)
      setConfirmBill(false)
    }
  }

  /** The server deletes the thing with its bill (and file), repairs and reminders. */
  async function deleteProduct() {
    if (!product) return
    setDeleting(true)
    try {
      await removeProduct(product.id)
    } catch (error) {
      toast.error(`Couldn’t delete it. ${(error as Error).message}`)
      setDeleting(false)
      return
    }
    useDocumentsStore.setState((s) => ({
      documents: s.documents.filter((d) => d.productId !== product.id),
    }))
    removeReminders(product.id)
    toast.success(`${product.name} deleted`)
    router.push("/my-stuff")
  }

  return (
    <div className="mx-auto box-content max-w-6xl px-4 pt-4 md:px-6 md:pt-8">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/my-stuff"
          className="inline-flex h-10 items-center font-bold text-ink-soft hover:text-ink"
        >
          ‹ My Stuff
        </Link>

        {editing ? (
          <div className="mt-2">
            <EditProduct product={product} onDone={() => setEditing(false)} />
          </div>
        ) : (
          <>
            <div className="mt-1 flex items-start justify-between gap-3">
              {product.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={product.imageUrl}
                  alt=""
                  className="size-14 shrink-0 rounded-2xl border border-line bg-white object-cover md:size-20"
                />
              )}
              <div className="min-w-0 flex-1">
                <h1 className="w-fit font-display text-3xl leading-tight font-extrabold tracking-tight md:text-5xl">
                  {product.name}
                </h1>
                {product.category && (
                  <p className="text-ink-soft">{product.category}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="h-9 shrink-0 rounded-full border-2 border-line bg-white px-4 text-sm font-bold hover:bg-paper-dark"
              >
                Edit
              </button>
            </div>

            {/* The one thing people come here for: am I still covered? */}
            <div className="mt-3 rounded-3xl border border-line bg-white p-4 shadow-[var(--shadow-card)]">
              <StatusBadge status={warrantyStatus(product.warrantyEnds)} />
              <p className="mt-1.5">
                <WarrantyLine ends={product.warrantyEnds} />
              </p>
            </div>

            <dl className="mt-3 grid grid-cols-2 gap-2">
              {details.map((d) => (
                <div
                  key={d.label}
                  className="rounded-2xl border border-line bg-white px-3 py-2"
                >
                  <dt className="text-sm text-ink-soft">{d.label}</dt>
                  <dd className="truncate font-extrabold">
                    {d.value ?? (
                      <button
                        type="button"
                        onClick={() => setEditing(true)}
                        className="font-bold text-ink-soft underline underline-offset-4"
                      >
                        Add
                      </button>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </>
        )}

        {/* Documents for this item */}
        <section className="mt-6">
          <div className="mb-2 flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-extrabold md:text-xl">
              Documents
            </h2>
            {/* One bill per thing, so Attach goes once it has one. */}
            {docs?.length === 0 && (
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                disabled={Boolean(attaching)}
                className="flex h-9 items-center gap-1.5 rounded-full border-2 border-line bg-white pr-4 pl-1.5 text-sm font-bold hover:bg-paper-dark disabled:pl-3 disabled:hover:bg-white"
              >
                {attaching ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    {attaching.progress !== undefined &&
                    attaching.progress < 100
                      ? `Uploading… ${attaching.progress}%`
                      : "Saving…"}
                  </>
                ) : (
                  <>
                    <CoffeeSticker size={24} />
                    Attach
                  </>
                )}
              </button>
            )}
          </div>
          <input
            ref={fileInput}
            type="file"
            accept="image/*,application/pdf"
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ""
              if (file) attachBill(file)
            }}
          />
          {docs === undefined ? (
            // Same as the repairs below while they load.
            <p className="flex items-center gap-2 rounded-3xl border border-line bg-white/60 px-4 py-3 text-sm text-ink-soft">
              <Loader2 className="size-4 animate-spin" /> Loading the bill…
            </p>
          ) : docs.length > 0 ? (
            <ul className="divide-y divide-line overflow-hidden rounded-3xl border border-line bg-white shadow-[var(--shadow-card)]">
              {docs.map((d) => (
                <li
                  key={d.id}
                  className={
                    "flex items-center justify-between gap-3 px-4 py-3 transition-opacity md:px-5" +
                    (deletingBill ? " opacity-50" : "")
                  }
                >
                  <div className="min-w-0">
                    <p className="truncate font-extrabold">{d.name}</p>
                    <p className="text-sm text-ink-soft">
                      Bill, added {formatDate(d.addedOn)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {d.url && (
                      <a
                        href={d.url}
                        target="_blank"
                        rel="noreferrer"
                        className="h-10 rounded-full bg-ink px-4 text-sm leading-10 font-bold text-white"
                      >
                        Open
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteBill(d)}
                      onBlur={() => !deletingBill && setConfirmBill(false)}
                      disabled={deletingBill}
                      aria-label={
                        confirmBill
                          ? `Yes, delete ${d.name}`
                          : `Delete ${d.name}`
                      }
                      className={
                        "flex h-10 items-center justify-center gap-1.5 rounded-full text-sm font-bold transition-colors " +
                        (confirmBill
                          ? "bg-[#b42330] px-3 text-white"
                          : "w-10 text-ink-soft hover:bg-pink-soft hover:text-[#b42330]")
                      }
                    >
                      {deletingBill ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Trash2 className="size-4" />
                      )}
                      {confirmBill && (deletingBill ? "Deleting…" : "Delete?")}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-3xl border border-dashed border-line bg-white/60 px-4 py-3 text-sm text-ink-soft">
              No bill yet. Attach one so it’s here when you need it.
            </p>
          )}
        </section>

        <ServiceHistory productId={product.id} productName={product.name} />

        {/* Delete, with a plain confirmation instead of a scary dialog */}
        <section className="mt-8 border-t border-line pt-4">
          {confirmDelete ? (
            <div className="rounded-3xl border border-line bg-white p-4">
              <p className="font-extrabold">Delete {product.name}?</p>
              <p className="mt-1 text-sm text-ink-soft">
                Its bill, repairs and reminders are deleted too. This can’t be
                undone.
              </p>
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={deleteProduct}
                  disabled={deleting}
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-[#b42330] px-5 font-bold text-white active:scale-95 disabled:opacity-70"
                >
                  {deleting && <Loader2 className="size-4 animate-spin" />}
                  {deleting ? "Deleting…" : "Yes, delete it"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  disabled={deleting}
                  className="h-11 rounded-full border-2 border-line px-5 font-bold hover:bg-paper-dark disabled:opacity-50"
                >
                  Keep it
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="h-11 font-bold text-[#b42330] underline underline-offset-4"
            >
              Delete this item
            </button>
          )}
        </section>
      </div>
    </div>
  )
}
