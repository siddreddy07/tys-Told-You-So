"use client"

import { useState } from "react"
import { SparklesSticker } from "stick-it-up"

import { DatePicker } from "@/components/date-picker"
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer"
import { addDays, addMonths, todayISO } from "@/lib/dates"
import { cn } from "@/lib/utils"
import { useRemindersStore } from "@/store/use-reminders-store"
import { useStuffStore } from "@/store/use-stuff-store"

const quickDates = [
  { label: "In a week", date: () => addDays(todayISO(), 7) },
  { label: "In a month", date: () => addMonths(todayISO(), 1) },
  { label: "In 6 months", date: () => addMonths(todayISO(), 6) },
]

/** "+ New reminder" button that opens a short drawer: what, when, for which item. */
export function NewReminder() {
  const addReminder = useRemindersStore((s) => s.addReminder)
  const products = useStuffStore((s) => s.products)

  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState("")
  const [due, setDue] = useState(addDays(todayISO(), 7))
  const [productId, setProductId] = useState("")
  const [titleMissing, setTitleMissing] = useState(false)

  function reset() {
    setTitle("")
    setDue(addDays(todayISO(), 7))
    setProductId("")
    setTitleMissing(false)
  }

  function save(event: React.FormEvent) {
    event.preventDefault()
    if (!title.trim()) {
      setTitleMissing(true)
      return
    }
    addReminder({
      id: crypto.randomUUID(),
      productId: productId || undefined,
      title: title.trim(),
      kind: "service",
      due,
      done: false,
    })
    setOpen(false)
    reset()
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="h-10 shrink-0 rounded-full bg-ink px-4 text-sm font-bold text-white transition-transform active:scale-95"
      >
        + New reminder
      </button>

      <Drawer
        open={open}
        onOpenChange={(next) => {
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
                  label="Remind me on"
                />
              </div>
            </div>

            {products.length > 0 && (
              <div>
                <label
                  htmlFor="rem-product"
                  className="mb-1.5 block font-extrabold"
                >
                  For{" "}
                  <span className="font-normal text-ink-soft">(optional)</span>
                </label>
                <select
                  id="rem-product"
                  value={productId}
                  onChange={(e) => setProductId(e.target.value)}
                  className="h-12 w-full rounded-2xl border-2 border-line bg-white px-3 font-bold outline-none focus:border-ink"
                >
                  <option value="">Nothing in particular</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              type="submit"
              className="h-12 w-full rounded-full bg-ink font-bold text-white active:scale-[0.98]"
            >
              Save reminder
            </button>
          </form>
        </DrawerContent>
      </Drawer>
    </>
  )
}
