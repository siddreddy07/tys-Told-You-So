"use client"

import { Check, SlidersHorizontal } from "lucide-react"
import { useState } from "react"

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"

/** Icon-only filter button; the choices open in a popover. The first option means "no filter". */
export function FilterButton<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { label: string; value: T }[]
  value: T
  onChange: (value: T) => void
}) {
  const [open, setOpen] = useState(false)
  const active = options.find((o) => o.value === value) ?? options[0]
  const filtered = value !== options[0].value

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        aria-label={`Filter: ${active.label}`}
        className={cn(
          "flex size-11 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
          filtered
            ? "border-ink bg-ink text-white"
            : "border-line bg-white hover:bg-paper-dark"
        )}
      >
        <SlidersHorizontal className="size-5" />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-48 gap-0 rounded-2xl p-1.5">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            onClick={() => {
              onChange(o.value)
              setOpen(false)
            }}
            className={cn(
              "flex h-10 items-center justify-between rounded-xl px-3 text-left text-sm font-bold hover:bg-paper-dark",
              value === o.value && "bg-butter-soft hover:bg-butter-soft"
            )}
          >
            {o.label}
            {value === o.value && <Check className="size-4" strokeWidth={3} />}
          </button>
        ))}
      </PopoverContent>
    </Popover>
  )
}
