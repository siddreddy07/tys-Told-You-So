"use client"

import { Check, ChevronDown, Loader2, Search } from "lucide-react"
import { useEffect, useRef, useState } from "react"

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { StatusBadge } from "@/components/status-badge"
import { api } from "@/lib/api"
import { formatDate, warrantyStatus } from "@/lib/dates"
import { cn } from "@/lib/utils"

export type PickedProduct = {
  id: string
  name: string
  brand?: string | null
  warrantyEnds?: string | null
}

/** "Until 8 Mar 2028", "Ended 14 Oct 2026" or "No warranty info", coloured by status. */
function WarrantyBadge({ ends }: { ends?: string | null }) {
  const status = warrantyStatus(ends ?? undefined)
  const label = !ends
    ? "No warranty info"
    : status === "expired"
      ? `Ended ${formatDate(ends)}`
      : `Until ${formatDate(ends)}`
  return <StatusBadge status={status} label={label} />
}

/**
 * Pick one of the user's things: a popover with a search box, searched on the server by name.
 * Nothing shows until they type. `forBill` offers only things without a bill yet.
 * `showWarranty` adds a badge with when each one's warranty ends.
 * An empty value means none picked (`noneLabel`).
 */
export function ProductPicker({
  id,
  value,
  onChange,
  forBill = false,
  showWarranty = false,
  noneLabel = "Not linked yet",
}: {
  id?: string
  value: PickedProduct | null
  onChange: (product: PickedProduct | null) => void
  forBill?: boolean
  showWarranty?: boolean
  noneLabel?: string
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<PickedProduct[]>()
  const [searchedFor, setSearchedFor] = useState<string>() // the query the results are for
  const [failed, setFailed] = useState(false)
  // Answers already fetched while this picker is open, so typing back over the same words asks nothing.
  const answers = useRef(new Map<string, PickedProduct[]>())
  const typed = query.trim()
  const loading = !failed && typed !== "" && searchedFor !== typed

  // Search as they type, a moment after they stop. Nothing is asked for until they type.
  useEffect(() => {
    if (!open || !typed) return
    const q = typed
    const known = answers.current.get(q.toLowerCase())
    if (known) {
      setResults(known)
      setSearchedFor(q)
      setFailed(false)
      return
    }
    let current = true
    const timer = setTimeout(() => {
      api<{ cards: PickedProduct[] }>(
        `/warranty-cards/search?q=${encodeURIComponent(q)}${forBill ? "&withoutBill=true" : ""}`
      )
        .then((data) => {
          if (!current) return
          answers.current.set(q.toLowerCase(), data.cards)
          setResults(data.cards)
          setSearchedFor(q)
          setFailed(false)
        })
        .catch(() => current && setFailed(true))
    }, 250)
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [open, typed, forBill])

  function pick(product: PickedProduct | null) {
    onChange(product)
    setOpen(false)
  }

  function openChange(next: boolean) {
    setOpen(next)
    if (!next) {
      answers.current.clear() // the list of things may change before it's opened again
      setQuery("")
      setResults(undefined)
      setSearchedFor(undefined)
      setFailed(false)
    }
  }

  const option =
    "flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2.5 text-left font-bold aria-selected:bg-butter-soft"

  return (
    <Popover open={open} onOpenChange={openChange}>
      <PopoverTrigger
        id={id}
        className="flex h-12 w-full cursor-pointer items-center justify-between gap-2 rounded-2xl border-2 border-line bg-white px-4 text-left font-bold outline-none focus-visible:border-ink data-popup-open:border-ink"
      >
        <span className={cn("truncate", !value && "text-ink-soft")}>
          {value?.name ?? noneLabel}
        </span>
        <ChevronDown className="size-4 shrink-0 text-ink-soft" />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-(--anchor-width) gap-0 rounded-2xl border border-line bg-white p-0 text-base shadow-[var(--shadow-card)] ring-0"
      >
        <div className="flex items-center gap-2 border-b border-line px-3">
          <Search className="size-4 shrink-0 text-ink-soft" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name"
            aria-label="Search your things by name"
            className="h-12 w-full min-w-0 bg-transparent outline-none placeholder:text-ink-soft"
          />
          {loading && (
            <Loader2 className="size-4 shrink-0 animate-spin text-ink-soft" />
          )}
        </div>

        <div role="listbox" className="max-h-64 overflow-y-auto p-1.5">
          <button
            type="button"
            role="option"
            aria-selected={!value}
            onClick={() => pick(null)}
            className={cn(option, "text-ink-soft")}
          >
            <span className="flex-1">{noneLabel}</span>
            {!value && <Check className="size-4" />}
          </button>

          {typed === "" && (
            <p className="px-3 py-2.5 text-sm text-ink-soft">
              {forBill
                ? "Search by the thing’s name to link this bill to its warranty card. Only things without a bill show up."
                : "Search by the thing’s name to find its warranty card."}
            </p>
          )}

          {typed !== "" &&
            searchedFor === typed &&
            results?.map((p) => (
              <button
                key={p.id}
                type="button"
                role="option"
                aria-selected={value?.id === p.id}
                onClick={() => pick(p)}
                className={option}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{p.name}</span>
                  {(p.brand || showWarranty) && (
                    <span className="mt-0.5 flex min-w-0 items-center gap-2">
                      {p.brand && (
                        <span className="truncate text-sm font-normal text-ink-soft">
                          {p.brand}
                        </span>
                      )}
                      {showWarranty && <WarrantyBadge ends={p.warrantyEnds} />}
                    </span>
                  )}
                </span>
                {value?.id === p.id && <Check className="size-4 shrink-0" />}
              </button>
            ))}

          {failed ? (
            <p className="px-3 py-2.5 text-sm text-[#b42330]">
              Couldn’t search right now. Try again.
            </p>
          ) : (
            typed !== "" &&
            !loading &&
            results?.length === 0 && (
              <p className="px-3 py-2.5 text-sm text-ink-soft">
                Nothing called “{typed}”{forBill && " without a bill"}.
              </p>
            )
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
