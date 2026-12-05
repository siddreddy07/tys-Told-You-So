"use client"

import { useState } from "react"

import { CurrencySelect } from "@/components/currency-select"
import { DatePicker } from "@/components/date-picker"
import {
  currencyOrGuess,
  DEFAULT_CURRENCY,
  formatMoney,
} from "@/lib/currencies"
import { formatDate, todayISO } from "@/lib/dates"
import { useAuthStore } from "@/store/use-auth-store"
import { useServiceStore } from "@/store/use-service-store"

const outlineButton =
  "h-9 rounded-full border-2 border-line bg-white px-4 text-sm font-bold transition-colors hover:bg-paper-dark"

/** Repairs and services for one product, newest first, with a small form to log one. */
export function ServiceHistory({ productId }: { productId: string }) {
  const allRecords = useServiceStore((s) => s.records)
  const addRecord = useServiceStore((s) => s.addRecord)
  const records = allRecords
    .filter((r) => r.productId === productId)
    .sort((a, b) => b.date.localeCompare(a.date))

  const [open, setOpen] = useState(false)
  const [what, setWhat] = useState("")
  const [date, setDate] = useState(todayISO())
  const [cost, setCost] = useState("")
  const userCurrency = currencyOrGuess(useAuthStore((s) => s.user?.currency))
  const [currency, setCurrency] = useState<string>()
  const [whatMissing, setWhatMissing] = useState(false)

  function close() {
    setOpen(false)
    setWhat("")
    setDate(todayISO())
    setCost("")
    setCurrency(undefined)
    setWhatMissing(false)
  }

  function save(event: React.FormEvent) {
    event.preventDefault()
    if (!what.trim()) {
      setWhatMissing(true)
      return
    }
    addRecord({
      id: crypto.randomUUID(),
      productId,
      date,
      what: what.trim(),
      cost: cost ? Number(cost) : undefined,
      currency: currency ?? userCurrency,
    })
    close()
  }

  // Spent so far, one total per currency ("₹2,500 + $40").
  const totals = new Map<string, number>()
  for (const r of records) {
    if (!r.cost) continue
    const code = r.currency ?? DEFAULT_CURRENCY
    totals.set(code, (totals.get(code) ?? 0) + r.cost)
  }
  const spent = [...totals].map(([code, sum]) => formatMoney(sum, code))

  return (
    <section className="mt-6">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-extrabold md:text-xl">
          Repairs and services
        </h2>
        {!open && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className={outlineButton}
          >
            + Log one
          </button>
        )}
      </div>

      {open && (
        <form
          onSubmit={save}
          className="mb-3 space-y-3 rounded-3xl border border-line bg-white p-4 shadow-[var(--shadow-card)]"
        >
          <div>
            <label htmlFor="svc-what" className="mb-2 block font-extrabold">
              What was done?
            </label>
            <input
              id="svc-what"
              autoFocus
              value={what}
              onChange={(e) => {
                setWhat(e.target.value)
                setWhatMissing(false)
              }}
              placeholder="Screen replaced, yearly service…"
              aria-invalid={whatMissing}
              className="h-12 w-full rounded-2xl border-2 border-line px-4 outline-none focus:border-ink aria-[invalid=true]:border-[#e5484d]"
            />
            {whatMissing && (
              <p className="mt-1.5 text-sm font-bold text-[#b42330]">
                Write a few words about it.
              </p>
            )}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-2 font-extrabold">When</p>
              <div className="flex">
                <DatePicker
                  value={date}
                  onChange={setDate}
                  label="Service date"
                />
              </div>
            </div>
            <div>
              <label htmlFor="svc-cost" className="mb-2 block font-extrabold">
                Cost (optional)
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
                  className="h-12 w-full min-w-0 rounded-2xl border-2 border-line px-4 outline-none focus:border-ink"
                />
                <CurrencySelect
                  value={currency ?? userCurrency}
                  onChange={setCurrency}
                />
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className="h-12 flex-1 rounded-full bg-ink font-bold text-white active:scale-95"
            >
              Save
            </button>
            <button
              type="button"
              onClick={close}
              className={outlineButton + " h-12 px-5"}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {records.length > 0 ? (
        <>
          <ul className="divide-y divide-line overflow-hidden rounded-3xl border border-line bg-white shadow-[var(--shadow-card)]">
            {records.map((r) => (
              <li
                key={r.id}
                className="flex items-center justify-between gap-3 px-4 py-3 md:px-5"
              >
                <div className="min-w-0">
                  <p className="truncate font-extrabold">{r.what}</p>
                  <p className="text-sm text-ink-soft">{formatDate(r.date)}</p>
                </div>
                {r.cost !== undefined && (
                  <p className="shrink-0 font-bold">
                    {formatMoney(r.cost, r.currency)}
                  </p>
                )}
              </li>
            ))}
          </ul>
          {spent.length > 0 && (
            <p className="mt-2 text-sm text-ink-soft">
              Spent on it so far:{" "}
              <span className="font-bold text-ink">{spent.join(" + ")}</span>
            </p>
          )}
        </>
      ) : (
        !open && (
          <p className="rounded-3xl border border-dashed border-line bg-white/60 px-4 py-3 text-sm text-ink-soft">
            No repairs yet. Keep it that way!
          </p>
        )
      )}
    </section>
  )
}
