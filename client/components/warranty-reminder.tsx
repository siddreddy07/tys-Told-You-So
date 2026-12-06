"use client"

import { Loader2, Pencil } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { DatePicker } from "@/components/date-picker"
import { earliestDue } from "@/components/new-reminder"
import { ProductPicker, type PickedProduct } from "@/components/product-picker"
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer"
import { addMonths, formatDate, todayISO } from "@/lib/dates"
import { useRemindersStore, type Reminder } from "@/store/use-reminders-store"
import { useStuffStore } from "@/store/use-stuff-store"

/**
 * Add or change a warranty reminder. There is one per thing and it comes from the thing's
 * warranty end date, so this really sets that date (the server then makes or moves the
 * reminder). With a `reminder` it's the pencil on that row, with no picker; without, it's
 * the "+ warranty" button: pick a thing, pick the date.
 */
export function WarrantyReminder({ reminder }: { reminder?: Reminder }) {
  const updateProduct = useStuffStore((s) => s.updateProduct)

  const [open, setOpen] = useState(false)
  const [product, setProduct] = useState<PickedProduct | null>(null)
  const [due, setDue] = useState(reminder?.due ?? addMonths(todayISO(), 12))
  const [busy, setBusy] = useState<"save" | "remove" | null>(null)
  const [sure, setSure] = useState(false) // removing needs a second tap

  const thingId = reminder?.productId ?? product?.id

  async function change(warrantyEnds: string | undefined, done: string) {
    if (!thingId) return toast.error("Pick a thing first.")
    setBusy(warrantyEnds ? "save" : "remove")
    try {
      await updateProduct(thingId, { warrantyEnds })
      await useRemindersStore.getState().load() // the server made, moved or removed it
      toast.success(done)
      setOpen(false)
    } catch (error) {
      toast.error(`Couldn’t save that. ${(error as Error).message}`)
    } finally {
      setBusy(null)
      setSure(false)
    }
  }

  function openChange(next: boolean) {
    if (busy) return
    setOpen(next)
    setSure(false)
    if (next) {
      setDue(reminder?.due ?? addMonths(todayISO(), 12))
      setProduct(null)
    }
  }

  return (
    <>
      {reminder ? (
        <button
          type="button"
          onClick={() => openChange(true)}
          aria-label={`Change the date: ${reminder.title}`}
          title="Change the date"
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-paper-dark transition-transform hover:bg-line active:scale-95"
        >
          <Pencil className="size-4" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => openChange(true)}
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-ink px-4 text-sm font-bold text-white transition-transform active:scale-95"
        >
          + warranty
        </button>
      )}

      <Drawer open={open} onOpenChange={openChange} showSwipeHandle>
        <DrawerContent className="bg-background md:inset-x-[max(1rem,calc(50%-18rem))]!">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              change(due, "Warranty date saved")
            }}
            className="space-y-4 overflow-y-auto px-4 pt-2 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-base md:px-6"
          >
            <DrawerTitle className="font-display text-2xl font-extrabold">
              {reminder ? "Warranty reminder" : "Add a warranty reminder"}
            </DrawerTitle>
            <p className="text-ink-soft">
              {reminder
                ? `${reminder.title.replace(/ warranty ends$/, "")}: its warranty end date is what you’re changing.`
                : "A thing has one warranty reminder, made from its warranty end date. Pick the thing and the date."}
            </p>

            <fieldset disabled={busy !== null} className="space-y-4 disabled:opacity-60">
              {!reminder && (
                <div>
                  <label htmlFor="war-thing" className="mb-1.5 block font-extrabold">
                    For
                  </label>
                  <ProductPicker
                    id="war-thing"
                    showWarranty
                    value={product}
                    onChange={setProduct}
                    noneLabel="Pick a thing"
                  />
                  {product?.warrantyEnds && (
                    <p className="mt-1.5 text-sm text-ink-soft">
                      It already ends on {formatDate(product.warrantyEnds)}. Saving moves it.
                    </p>
                  )}
                </div>
              )}
              <div>
                <p className="mb-1.5 font-extrabold">Warranty ends on</p>
                <div className="flex">
                  <DatePicker
                    value={due}
                    onChange={setDue}
                    range="future"
                    earliest={earliestDue()}
                    label="Warranty ends on"
                  />
                </div>
                <p className="mt-1.5 text-sm text-ink-soft">
                  You’re reminded before this date: {formatDate(earliestDue())} or later.
                </p>
              </div>
            </fieldset>

            <button
              type="submit"
              disabled={busy !== null || (!reminder && !product)}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-ink font-bold text-white active:scale-[0.98] disabled:opacity-60"
            >
              {busy === "save" && <Loader2 className="size-4 animate-spin" />}
              {busy === "save" ? "Saving…" : "Save"}
            </button>
            {reminder && (
              <button
                type="button"
                onClick={() => (sure ? change(undefined, "Warranty date removed") : setSure(true))}
                disabled={busy !== null}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full border-2 border-line font-bold text-[#b42330] disabled:opacity-70"
              >
                {busy === "remove" && <Loader2 className="size-4 animate-spin" />}
                {sure ? "Tap again to remove it" : "Remove the warranty date"}
              </button>
            )}
          </form>
        </DrawerContent>
      </Drawer>
    </>
  )
}
