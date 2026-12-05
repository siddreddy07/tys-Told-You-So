"use client"

import { Loader2 } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import { CoffeeSticker } from "stick-it-up"

import { ProductPicker, type PickedProduct } from "@/components/product-picker"
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer"
import { useDocumentsStore, type Doc } from "@/store/use-documents-store"
import { useStuffStore } from "@/store/use-stuff-store"

/**
 * One drawer for a bill: a new file (upload and save it on the server, linked to its warranty
 * card) or an existing one (open it, or link it to another thing).
 * Pass `file` for a new upload, or `doc` to edit. Neither means closed.
 */
export function DocDrawer({
  file,
  doc,
  onClose,
}: {
  file?: File
  doc?: Doc
  onClose: () => void
}) {
  const products = useStuffStore((s) => s.products)
  const uploadBill = useDocumentsStore((s) => s.uploadBill)
  const linkBill = useDocumentsStore((s) => s.linkBill)
  // null when idle; while saving, the upload's progress (0–100) once it starts.
  const [saving, setSaving] = useState<{ progress?: number } | null>(null)

  const open = Boolean(file || doc)
  const [product, setProduct] = useState<PickedProduct | null>(null)

  // Each time a new file or document is opened, start from its linked thing (or none).
  const [openedFor, setOpenedFor] = useState<File | Doc>()
  if ((file ?? doc) !== openedFor) {
    setOpenedFor(file ?? doc)
    const name =
      doc?.productName ?? products.find((p) => p.id === doc?.productId)?.name
    setProduct(doc?.productId && name ? { id: doc.productId, name } : null)
  }

  async function save() {
    setSaving({})
    try {
      if (file) {
        // The file goes to ImageKit, then the bill is saved with the card's id, so they're linked.
        await uploadBill(file, product, (progress) => setSaving({ progress }))
        toast.success(product ? `Bill saved for ${product.name}` : "Bill saved")
      } else if (doc) {
        await linkBill(doc.id, product)
        toast.success("Bill updated")
      }
    } catch (error) {
      toast.error(`Couldn’t save the bill. ${(error as Error).message}`)
      setSaving(null)
      return
    }
    setSaving(null)
    onClose()
  }

  const fileName = file?.name ?? doc?.name ?? ""

  return (
    <Drawer
      open={open}
      // It can't be closed while the bill is uploading.
      onOpenChange={(next) => !next && !saving && onClose()}
      showSwipeHandle
    >
      <DrawerContent className="bg-background md:inset-x-[max(1rem,calc(50%-18rem))]!">
        <div className="space-y-4 overflow-y-auto px-4 pt-2 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-base md:px-6">
          <div className="flex items-center gap-3">
            <CoffeeSticker size={40} className="shrink-0" />
            <div className="min-w-0">
              <DrawerTitle className="font-display text-2xl leading-tight font-extrabold">
                {file ? "Save this file" : "Document"}
              </DrawerTitle>
              <p className="truncate text-sm text-ink-soft">{fileName}</p>
            </div>
            {doc?.url && (
              <a
                href={doc.url}
                target="_blank"
                rel="noreferrer"
                className="ml-auto h-9 shrink-0 rounded-full bg-ink px-4 text-sm leading-9 font-bold text-white"
              >
                Open
              </a>
            )}
          </div>

          <div>
            <p className="mb-1.5 font-extrabold">What is it?</p>
            {/* Only bills for now, so it's chosen for them. */}
            <span
              aria-pressed="true"
              className="inline-flex h-10 items-center rounded-full border-2 border-ink bg-ink px-4 text-sm font-bold text-white"
            >
              Bill
            </span>
          </div>

          <div>
            <label
              htmlFor="doc-product"
              className="mb-1.5 block font-extrabold"
            >
              For which thing?
            </label>
            {/* Locked while the bill uploads. */}
            <fieldset disabled={Boolean(saving)}>
              <ProductPicker
                id="doc-product"
                forBill
                value={product}
                onChange={setProduct}
              />
            </fieldset>
          </div>

          <button
            type="button"
            onClick={save}
            disabled={Boolean(saving)}
            className="relative h-12 w-full overflow-hidden rounded-full bg-ink font-bold text-white active:scale-[0.98] disabled:opacity-90 disabled:active:scale-100"
          >
            {/* The upload fills the button from left to right. */}
            {saving?.progress !== undefined && (
              <span
                aria-hidden="true"
                className="absolute inset-y-0 left-0 bg-white/20 transition-[width]"
                style={{ width: `${saving.progress}%` }}
              />
            )}
            <span className="relative inline-flex items-center gap-2">
              {saving && <Loader2 className="size-4 animate-spin" />}
              {!saving
                ? file
                  ? "Save bill"
                  : "Save changes"
                : saving.progress !== undefined && saving.progress < 100
                  ? `Uploading… ${saving.progress}%`
                  : "Saving…"}
            </span>
          </button>
        </div>
      </DrawerContent>
    </Drawer>
  )
}
