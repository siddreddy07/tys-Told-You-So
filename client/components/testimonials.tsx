"use client"

import { useEffect, useState } from "react"

import { Marquee } from "@/components/ui/marquee"
import { Skeleton } from "@/components/ui/skeleton"
import { api } from "@/lib/api"
import { cn } from "@/lib/utils"

type Testimonial = {
  id: string
  name: string
  avatarColor: string
  description: string
}

/** One note stuck on the wall: a strip of tape, a little tilt, the words, who said them. */
function Note({ t, index }: { t: Testimonial; index: number }) {
  return (
    <figure
      className={cn(
        "relative flex h-36 w-60 shrink-0 flex-col justify-between gap-2 rounded-3xl border border-line bg-white p-4 pt-5 shadow-(--shadow-card) lg:h-44 lg:w-80 lg:gap-4 lg:p-5 lg:pt-6",
        // Alternate the tilt so the row looks stuck on by hand.
        index % 2 === 0 ? "-rotate-1" : "rotate-1"
      )}
    >
      {/* The tape */}
      <span
        aria-hidden="true"
        className="absolute -top-2 left-1/2 h-4 w-14 -translate-x-1/2 -rotate-3 rounded-sm bg-butter-soft/90"
      />
      <blockquote className="line-clamp-3 text-sm lg:line-clamp-4 lg:text-base">“{t.description}”</blockquote>
      <figcaption className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="grid size-8 shrink-0 place-items-center rounded-full border-2 border-line font-display text-base font-extrabold lg:size-10 lg:text-lg"
          style={{ backgroundColor: t.avatarColor }}
        >
          {t.name.charAt(0).toUpperCase()}
        </span>
        <span className="min-w-0 truncate text-sm font-extrabold lg:text-base">{t.name}</span>
      </figcaption>
    </figure>
  )
}

/**
 * What people say, drifting past in one or two rows (the second runs the other way).
 * "No testimonials yet." shows when there are none. The server sends the 20 newest and the total.
 */
export function Testimonials() {
  // null while loading; [] when there are none or they couldn't be loaded.
  const [items, setItems] = useState<Testimonial[] | null>(null)
  const [total, setTotal] = useState(0)

  useEffect(() => {
    api<{ testimonials: Testimonial[]; total: number }>("/testimonials")
      .then((r) => {
        setItems(r.testimonials)
        setTotal(r.total)
      })
      .catch(() => setItems([]))
  }, [])

  if (items && items.length === 0) {
    return <p className="mt-6 text-center text-ink-soft">No testimonials yet.</p>
  }

  if (!items) {
    return (
      <div className="mt-4 flex gap-4 overflow-hidden px-2 py-4" aria-hidden="true">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-36 w-60 shrink-0 rounded-3xl lg:h-44 lg:w-80" />
        ))}
      </div>
    )
  }

  // Two rows on every screen, the second the other way. With only a few notes, one row.
  const rows = items.length >= 2 ? [items.filter((_, i) => i % 2 === 0), items.filter((_, i) => i % 2 === 1)] : [items]
  // Moves sideways only: touch-pan-y lets a swipe scroll the page, and nothing here scrolls up or down.
  const rowClass = "touch-pan-y overflow-y-hidden py-2 [--duration:60s] motion-reduce:overflow-x-auto lg:py-4"

  return (
    <div className="relative mt-4" role="region" aria-label="What people say about Told You So">
      <p className="text-center text-sm font-bold text-ink-soft">
        {total} {total === 1 ? "note" : "notes"} from people using TYS
      </p>
      {rows.map((row, r) => (
        <Marquee
          key={r}
          reverse={r === 1}
          pauseOnHover
          repeat={4}
          className={cn(rowClass, r === 1 && "[--duration:75s]")}
        >
          {row.map((t, i) => (
            <Note key={t.id} t={t} index={i + r} />
          ))}
        </Marquee>
      ))}
      {/* Faded edges, in the page's own cream */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-linear-to-r from-background to-transparent md:w-32" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-linear-to-l from-background to-transparent md:w-32" />
    </div>
  )
}
