"use client"

import { useEffect, useState } from "react"
import { CoffeeSticker } from "stick-it-up"

import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer"
import { todayISO } from "@/lib/dates"
import { cn } from "@/lib/utils"
import {
  useDocumentsStore,
  type Doc,
  type DocType,
} from "@/store/use-documents-store"
import { useStuffStore } from "@/store/use-stuff-store"

const docTypes: DocType[] = [
  "Invoice",
  "Warranty card",
  "Manual",
  "Service bill",
]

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
  const [type, setType] = useState<DocType>("Invoice")
  const [productId, setProductId] = useState("")

  // Load the chosen document's current values each time the drawer opens.
  useEffect(() => {
    setType(doc?.type ?? "Invoice")
    setProductId(doc?.productId ?? "")
  }, [doc, file])

  function save() {
    if (file) {
      addDocument({
        id: crypto.randomUUID(),
        name: file.name,
        type,
        productId: productId || undefined,
        addedOn: todayISO(),
        url: URL.createObjectURL(file),
      })
    } else if (doc) {
      updateDocument(doc.id, { type, productId: productId || undefined })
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
            <div className="-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 md:-mx-6 md:px-6">
              {docTypes.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  aria-pressed={type === t}
                  className={cn(
                    "h-10 shrink-0 rounded-full border-2 px-4 text-sm font-bold whitespace-nowrap active:scale-95",
                    type === t
                      ? "border-ink bg-ink text-white"
                      : "border-line bg-white hover:bg-paper-dark"
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="doc-product"
              className="mb-1.5 block font-extrabold"
            >
              For which thing?
            </label>
            <select
              id="doc-product"
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="h-12 w-full rounded-2xl border-2 border-line bg-white px-3 font-bold outline-none focus:border-ink"
            >
              <option value="">Not linked yet</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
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
