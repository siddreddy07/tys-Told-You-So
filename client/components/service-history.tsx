"use client"

import { Loader2, Trash2 } from "lucide-react"
import { useEffect, useState } from "react"
import { toast } from "sonner"

import { CurrencySelect } from "@/components/currency-select"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  currencyOrGuess,
  DEFAULT_CURRENCY,
  formatMoney,
} from "@/lib/currencies"
import { api } from "@/lib/api"
import { formatDate } from "@/lib/dates"
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"
import { useAuthStore } from "@/store/use-auth-store"

/** A repair or service, as the server keeps it. Its date is when it was logged. */
type Repair = {
  id: string
  content: string
  cost: number | null
  currency: string
  createdAt: string
}

const outlineButton =
  "h-9 rounded-full border-2 border-line bg-white px-4 text-sm font-bold transition-colors hover:bg-paper-dark"

/** Repairs and services for one thing, newest first, from the server, with a small dialog to log one. */
export function ServiceHistory({
  productId,
  productName,
}: {
  productId: string
  productName: string
}) {
  const [records, setRecords] = useState<Repair[]>()
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string>()

  const [open, setOpen] = useState(false)
  const [what, setWhat] = useState("")
  const [cost, setCost] = useState("")
  const userCurrency = currencyOrGuess(useAuthStore((s) => s.user?.currency))
  const [currency, setCurrency] = useState<string>()
  const [whatMissing, setWhatMissing] = useState(false)

  useEffect(() => {
    let current = true
    api<{ repairs: Repair[] }>(`/repairs?warrantyCardId=${productId}&limit=50`)
      .then((data) => current && setRecords(data.repairs))
      .catch((error: Error) => {
        if (!current) return
        setRecords([])
        toast.error(`Couldn’t load repairs. ${error.message}`)
      })
    return () => {
      current = false
    }
  }, [productId])

  function close() {
    if (saving) return
    setOpen(false)
    setWhat("")
    setCost("")
    setCurrency(undefined)
    setWhatMissing(false)
  }

  async function save(event: React.FormEvent) {
    event.preventDefault()
    if (!what.trim()) {
      setWhatMissing(true)
      return
    }
    setSaving(true)
    try {
      const { repair } = await api<{ repair: Repair }>("/repairs", {
        warrantyCardId: productId,
        content: what.trim(),
        cost: cost ? Number(cost) : null,
        currency: currency ?? userCurrency,
      })
      setRecords((list) => [repair, ...(list ?? [])])
      toast.success("Repair logged")
    } catch (error) {
      toast.error((error as Error).message)
      return
    } finally {
      setSaving(false)
    }
    setOpen(false)
    setWhat("")
    setCost("")
    setCurrency(undefined)
  }

  async function remove(repair: Repair) {
    setDeletingId(repair.id)
    try {
      await api(`/repairs/${repair.id}`, undefined, "DELETE")
      setRecords((list) => list?.filter((r) => r.id !== repair.id))
      toast.success("Repair deleted")
    } catch (error) {
      toast.error((error as Error).message)
    } finally {
      setDeletingId(undefined)
    }
  }

  // Spent so far, one total per currency ("₹2,500 + $40").
  const totals = new Map<string, number>()
  for (const r of records ?? []) {
    if (!r.cost) continue
    const code = r.currency || DEFAULT_CURRENCY
    totals.set(code, (totals.get(code) ?? 0) + r.cost)
  }
  const spent = [...totals].map(([code, sum]) => formatMoney(sum, code))

  return (
    <section className="mt-6">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-extrabold md:text-xl">
          Repairs and services
        </h2>

        <button
          type="button"
          onClick={() => setOpen(true)}
          className={outlineButton}
        >
          + Add
        </button>
      </div>

      {spent.length > 0 && (
        <p className="mt-2 text-sm text-ink-soft">
          Total <span className="font-bold text-ink">{spent.join(" + ")}</span>
        </p>
      )}

      {/* A small dialog to log one repair: what, when, and what it cost. */}
      <Dialog open={open} onOpenChange={(next) => !next && close()}>
        {/* shadcn's dialog, made to match the app: cream, softer corners, bigger title,
            and its ✕ lined up with the title. */}
        <DialogContent className="rounded-2xl bg-background p-5 text-base shadow-[0_24px_60px_rgb(38_34_43/0.25)] ring-0 sm:max-w-[24rem] [&>[data-slot=dialog-close]]:top-4 [&>[data-slot=dialog-close]]:right-4 [&>[data-slot=dialog-close]]:size-9 [&>[data-slot=dialog-close]]:rounded-full">
          <form onSubmit={save} className="grid gap-4">
            <DialogHeader className="gap-1 pr-8">
              {/* The thing being repaired, so it's clear which one this is for. */}
              <DialogTitle className="line-clamp-1 truncate font-display text-lg leading-tight font-extrabold">
                {productName}
              </DialogTitle>
              <DialogDescription className="line-clamp-2 text-sm text-ink-soft">
                Log a repair: what was fixed or serviced, and what it cost.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="svc-what"
                  className="mb-1.5 block text-sm font-extrabold"
                >
                  What was done?
                </label>
                <input
                  id="svc-what"
                  autoFocus
                  maxLength={500}
                  value={what}
                  onChange={(e) => {
                    setWhat(e.target.value)
                    setWhatMissing(false)
                  }}
                  placeholder="Screen replaced, yearly service…"
                  aria-invalid={whatMissing}
                  className="h-12 w-full rounded-2xl border-2 border-line bg-white px-4 font-bold outline-none placeholder:font-normal focus:border-ink aria-[invalid=true]:border-[#e5484d]"
                />
                {whatMissing && (
                  <p className="mt-1.5 text-sm font-bold text-[#b42330]">
                    Write a few words about it.
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="svc-cost"
                  className="mb-1.5 block text-sm font-extrabold"
                >
                  Cost{" "}
                  <span className="font-normal text-ink-soft">(optional)</span>
                </label>
                <div className="flex gap-2">
                  <input
                    id="svc-cost"
                    inputMode="numeric"
                    value={cost}
                    onChange={(e) =>
                      setCost(e.target.value.replace(/[^0-9]/g, ""))
                    }
                    placeholder="0"
                    className="h-12 w-full min-w-0 rounded-2xl border-2 border-line bg-white px-4 font-bold outline-none placeholder:font-normal focus:border-ink"
                  />
                  <CurrencySelect
                    value={currency ?? userCurrency}
                    onChange={setCurrency}
                  />
                </div>
              </div>
            </div>

            <DialogFooter className="-mx-5 -mb-5 flex-row gap-2 rounded-b-2xl border-line bg-white/60 px-5 py-4">
              <DialogClose
                disabled={saving}
                className={
                  outlineButton + " h-11 shrink-0 px-5 disabled:opacity-50"
                }
              >
                Cancel
              </DialogClose>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-ink font-bold text-white active:scale-95 disabled:opacity-70"
              >
                {saving && <Loader2 className="size-4 animate-spin" />}
                {saving ? "Saving…" : "Save"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {records === undefined ? (
        <p className="flex items-center gap-2 rounded-3xl border border-line bg-white/60 px-4 py-3 text-sm text-ink-soft">
          <Loader2 className="size-4 animate-spin" /> Loading repairs…
        </p>
      ) : records.length > 0 ? (
        <>
          <ul className="line-clamp-2 divide-y divide-line truncate overflow-hidden rounded-xl border border-line bg-white text-xs shadow-[var(--shadow-card)] sm:text-sm">
            {records.map((r) => {
              const deleting = deletingId === r.id
              return (
                <li
                  key={r.id}
                  className={
                    "flex items-center justify-between gap-3 p-2 transition-opacity md:px-3" +
                    (deleting ? " opacity-50" : "")
                  }
                >
                  {/* The row shows one line; a tap opens the whole repair. */}
                  <Popover>
                    <PopoverTrigger className="min-w-0 flex-1 cursor-pointer rounded-xl px-1 py-0.5 text-left focus-visible:ring-2 focus-visible:ring-ink focus-visible:outline-none">
                      <p className="truncate font-extrabold">{r.content}</p>
                      <p className="text-xs text-ink-soft sm:text-sm">
                        {formatDate(r.createdAt.slice(0, 10))}
                      </p>
                    </PopoverTrigger>
                    <PopoverContent
                      align="start"
                      className="w-80 max-w-[calc(100vw-2rem)] gap-3 rounded-2xl border border-line bg-white p-4 text-base shadow-[var(--shadow-card)] ring-0"
                    >
                      <PopoverHeader className="gap-1">
                        <PopoverTitle className="text-xs font-extrabold tracking-wide text-ink-soft uppercase">
                          What was done
                        </PopoverTitle>
                        <PopoverDescription className="font-bold break-words whitespace-pre-wrap text-ink">
                          {r.content}
                        </PopoverDescription>
                      </PopoverHeader>
                      <dl className="grid grid-cols-2 gap-3 border-t border-line pt-3 text-sm">
                        <div>
                          <dt className="text-ink-soft">Logged on</dt>
                          <dd className="font-bold">
                            {formatDate(r.createdAt.slice(0, 10))}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-ink-soft">Cost</dt>
                          <dd className="font-bold">
                            {r.cost !== null
                              ? formatMoney(r.cost, r.currency)
                              : "Not added"}
                          </dd>
                        </div>
                      </dl>
                    </PopoverContent>
                  </Popover>
                  <div className="flex shrink-0 items-center gap-1">
                    {r.cost !== null && (
                      <p className="font-bold text-red-600">
                        {formatMoney(r.cost, r.currency)}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => remove(r)}
                      disabled={deleting}
                      aria-label={`Delete ${r.content}`}
                      className="grid size-9 place-items-center rounded-full text-ink-soft transition-colors hover:bg-pink-soft hover:text-[#b42330] disabled:hover:bg-transparent"
                    >
                      {deleting ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Trash2 className="size-4" />
                      )}
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        </>
      ) : (
        <p className="rounded-3xl border border-dashed border-line bg-white/60 px-4 py-3 text-sm text-ink-soft">
          No repairs yet. Keep it that way!
        </p>
      )}
    </section>
  )
}
