"use client"

import { useState } from "react"

import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { formatDate, fromISO, toISO } from "@/lib/dates"
import { cn } from "@/lib/utils"

/** A date button that opens the calendar in a popover. Value is YYYY-MM-DD or "". */
export function DatePicker({
  value,
  onChange,
  range = "past",
  earliest,
  label,
}: {
  value: string
  onChange: (value: string) => void
  /** past: purchases. future: reminders. any: warranty end dates. */
  range?: "past" | "future" | "any"
  /** With range "future": the first day that can be picked (YYYY-MM-DD), instead of today. */
  earliest?: string
  /** Accessible name, e.g. "Bought on". */
  label: string
}) {
  const [open, setOpen] = useState(false)
  const now = new Date()

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        aria-label={`${label}: ${value ? formatDate(value) : "not set"}`}
        className={cn(
          "h-12 min-w-0 flex-1 rounded-2xl border-2 bg-white px-4 text-left font-bold",
          open ? "border-ink" : "border-line"
        )}
      >
        {value ? formatDate(value) : "Pick a date"}
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="start"
        sideOffset={8}
        className="w-auto rounded-2xl p-0"
      >
        <Calendar
          mode="single"
          captionLayout="dropdown"
          selected={value ? fromISO(value) : undefined}
          defaultMonth={value ? fromISO(value) : now}
          startMonth={
            range === "future"
              ? earliest
                ? fromISO(earliest)
                : now
              : new Date(2000, 0)
          }
          endMonth={
            range === "past" ? now : new Date(now.getFullYear() + 10, 11)
          }
          disabled={
            range === "past"
              ? { after: now }
              : range === "future"
                ? { before: earliest ? fromISO(earliest) : now }
                : undefined
          }
          onSelect={(date) => {
            if (date) onChange(toISO(date))
            setOpen(false)
          }}
          className="rounded-2xl [--cell-size:--spacing(10)]"
        />
      </PopoverContent>
    </Popover>
  )
}
