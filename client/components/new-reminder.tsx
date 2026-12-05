"use client"

import { Loader2, Lock } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import { SparklesSticker } from "stick-it-up"

import { DatePicker } from "@/components/date-picker"
import { ProductPicker, type PickedProduct } from "@/components/product-picker"
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer"
import { addDays, addMonths, formatDate, todayISO } from "@/lib/dates"
import { cn } from "@/lib/utils"
import { useAuthStore } from "@/store/use-auth-store"
import {
  PRO_PER_MONTH,
  reminderUsage,
  useRemindersStore,
} from "@/store/use-reminders-store"

/**
 * At least a day's notice: the earliest is the day after tomorrow, whatever the time now
 * (on 5 Dec, even at 23:59, the 6th can't be picked). The server refuses today and earlier.
 */
const earliestDue = () => addDays(todayISO(), 2)

const quickDates = [
  { label: "In a week", date: () => addDays(todayISO(), 7) },
  { label: "In a month", date: () => addMonths(todayISO(), 1) },
  { label: "In 6 months", date: () => addMonths(todayISO(), 6) },
]

/** "+ New reminder" button that opens a short drawer: what, when, for which item. */
export function NewReminder({ label = "+ reminder" }: { label?: string }) {
  const addReminder = useRemindersStore((s) => s.addReminder)
  const isPro = useAuthStore((s) => s.user?.isPro ?? false)
  const reminders = useRemindersStore((s) => s.reminders)
  // Free: one open at a time. Pro: 5 new a month. The server checks again on Save.
  const { full } = reminderUsage(reminders, isPro)

  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState("")
  const [due, setDue] = useState(addDays(todayISO(), 7))
  const [product, setProduct] = useState<PickedProduct | null>(null)
  const [titleMissing, setTitleMissing] = useState(false)
  const [saving, setSaving] = useState(false)

  function reset() {
    setTitle("")
    setDue(addDays(todayISO(), 7))
    setProduct(null)
    setTitleMissing(false)
  }

  async function save(event: React.FormEvent) {
    event.preventDefault()
    if (!title.trim()) {
      setTitleMissing(true)
      return
    }
    setSaving(true)
    try {
      await addReminder({ title: title.trim(), due, productId: product?.id })
    } catch (error) {
      toast.error(`Couldn’t save the reminder. ${(error as Error).message}`)
      setSaving(false)
      return
    }
    toast.success("Reminder saved")
    setSaving(false)
    setOpen(false)
    reset()
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          // Said before they fill anything in.
          if (full) {
            toast.info(
              isPro
                ? `You’ve made all ${PRO_PER_MONTH} reminders for this month. More next month.`
                : "Free plan: one reminder at a time. Mark it done to add another."
            )
            return
          }
          setOpen(true)
        }}
        aria-disabled={full}
        className={cn(
          "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-bold transition-transform active:scale-95",
          full ? "bg-paper-dark text-ink-soft" : "bg-ink text-white"
        )}
      >
        {full && <Lock className="size-3.5" />}
        {label}
      </button>

      <Drawer
        open={open}
        onOpenChange={(next) => {
          if (saving) return // stays open until the save is done
          setOpen(next)
          if (!next) reset()
        }}
        showSwipeHandle
      >
        <DrawerContent className="bg-background md:inset-x-[max(1rem,calc(50%-18rem))]!">
          <form
            onSubmit={save}
            className="space-y-4 overflow-y-auto px-4 pt-2 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-base md:px-6"
          >
            <div className="flex items-center gap-2">
              <SparklesSticker size={36} />
              <DrawerTitle className="font-display text-2xl font-extrabold">
                New reminder
              </DrawerTitle>
            </div>

            <fieldset
              disabled={saving}
              className="space-y-4 transition-opacity disabled:opacity-60"
            >
              <div>
                <label
                  htmlFor="rem-title"
                  className="mb-1.5 block font-extrabold"
                >
                  Remind me to
                </label>
                <input
                  id="rem-title"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value)
                    setTitleMissing(false)
                  }}
                  placeholder="Service the AC, renew insurance…"
                  aria-invalid={titleMissing}
                  className="h-12 w-full rounded-2xl border-2 border-line bg-white px-4 outline-none focus:border-ink aria-[invalid=true]:border-[#e5484d]"
                />
                {titleMissing && (
                  <p className="mt-1 text-sm font-bold text-[#b42330]">
                    Write what to remind you about.
                  </p>
                )}
              </div>

              <div>
                <p className="mb-1.5 font-extrabold">When</p>
                <div className="-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 pb-2 md:-mx-6 md:px-6">
                  {quickDates.map((q) => {
                    const date = q.date()
                    return (
                      <button
                        key={q.label}
                        type="button"
                        onClick={() => setDue(date)}
                        aria-pressed={due === date}
                        className={cn(
                          "h-10 shrink-0 rounded-full border-2 px-4 text-sm font-bold whitespace-nowrap active:scale-95",
                          due === date
                            ? "border-ink bg-ink text-white"
                            : "border-line bg-white hover:bg-paper-dark"
                        )}
                      >
                        {q.label}
                      </button>
                    )
                  })}
                </div>
                <div className="flex">
                  <DatePicker
                    value={due}
                    onChange={setDue}
                    range="future"
                    earliest={earliestDue()}
                    label="Remind me on"
                  />
                </div>
                <p className="mt-1.5 text-sm text-ink-soft">
                  At least a day’s notice: {formatDate(earliestDue())} or later.
                </p>
              </div>

              <div>
                <label
                  htmlFor="rem-product"
                  className="mb-1.5 block font-extrabold"
                >
                  For{" "}
                  <span className="font-normal text-ink-soft">(optional)</span>
                </label>
                <ProductPicker
                  id="rem-product"
                  showWarranty
                  value={product}
                  onChange={setProduct}
                  noneLabel="Nothing in particular"
                />
              </div>
            </fieldset>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-ink font-bold text-white active:scale-[0.98] disabled:opacity-90 disabled:active:scale-100"
            >
              {saving && <Loader2 className="size-4 animate-spin" />}
              {saving ? "Saving…" : "Save reminder"}
            </button>
          </form>
        </DrawerContent>
      </Drawer>
    </>
  )
}
