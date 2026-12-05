"use client"

import { useState } from "react"
import { CoffeeSticker } from "stick-it-up"

import { ProductPicker, type PickedProduct } from "@/components/product-picker"
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer"
import { todayISO } from "@/lib/dates"
import { useDocumentsStore, type Doc } from "@/store/use-documents-store"
import { useStuffStore } from "@/store/use-stuff-store"

/**
 * One drawer for a document: a new file (save it) or an existing one (open, relink, retype).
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
  const addDocument = useDocumentsStore((s) => s.addDocument)
  const updateDocument = useDocumentsStore((s) => s.updateDocument)

  const open = Boolean(file || doc)
  const [product, setProduct] = useState<PickedProduct | null>(null)

  // Each time a new file or document is opened, start from its linked thing (or none).
  const [openedFor, setOpenedFor] = useState<File | Doc>()
  if ((file ?? doc) !== openedFor) {
    setOpenedFor(file ?? doc)
    const linked = products.find((p) => p.id === doc?.productId)
    setProduct(linked ? { id: linked.id, name: linked.name } : null)
  }

  function save() {
    if (file) {
      addDocument({
        id: crypto.randomUUID(),
        name: file.name,
        type: "Invoice", // only bills for now
        productId: product?.id,
        addedOn: todayISO(),
        url: URL.createObjectURL(file),
      })
    } else if (doc) {
      updateDocument(doc.id, { productId: product?.id })
    }
    onClose()
  }

  const fileName = file?.name ?? doc?.name ?? ""

  return (
    <Drawer
      open={open}
      onOpenChange={(next) => !next && onClose()}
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
            <ProductPicker
              id="doc-product"
              forBill
              value={product}
              onChange={setProduct}
            />
          </div>

          <button
            type="button"
            onClick={save}
            className="h-12 w-full rounded-full bg-ink font-bold text-white active:scale-[0.98]"
          >
            {file ? "Save file" : "Save changes"}
          </button>
        </div>
      </DrawerContent>
    </Drawer>
  )
}
