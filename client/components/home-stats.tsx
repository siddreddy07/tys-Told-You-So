"use client"

import { animate, useInView } from "motion/react"
import { useEffect, useRef, useState } from "react"
import { CherrySticker, FlameSticker, SparklesSticker } from "stick-it-up"

import { TysMark } from "@/components/tys-mark"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { useAuthStore } from "@/store/use-auth-store"
import { useStatsStore } from "@/store/use-stats-store"

const number = (n: number) => n.toLocaleString("en-IN")

/** A number that counts up from 0 the first time it's on screen. */
function Count({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const seen = useInView(ref, { once: true })
  const [shown, setShown] = useState(0)

  useEffect(() => {
    if (!seen) return
    const run = animate(0, to, {
      duration: 0.9,
      ease: "easeOut",
      onUpdate: (v) => setShown(Math.round(v)),
    })
    return () => run.stop()
  }, [seen, to])

  return (
    <span ref={ref} aria-label={number(to)}>
      <span aria-hidden="true">{number(shown)}</span>
    </span>
  )
}

/**
 * Totals for people who haven't signed up: sticker cards, two across on a phone and four
 * across from tablet up. Nothing shows once you're signed in, or if they can't be loaded.
 */
export function HomeStats() {
  const signedOut = useAuthStore((s) => s.status === "signed-out")
  const stats = useStatsStore((s) => s.stats)
  const status = useStatsStore((s) => s.status)
  const load = useStatsStore((s) => s.load)

  useEffect(() => {
    if (signedOut) load()
  }, [signedOut, load])

  if (!signedOut || status === "error") return null

  const cards = [
    { label: "People using TYS", value: stats?.people, bg: "bg-butter-soft", sticker: <TysMark size={52} /> },
    { label: "Active this week", value: stats?.active, bg: "bg-pink-soft", sticker: <FlameSticker size={52} /> },
    { label: "Things saved", value: stats?.things, bg: "bg-mint-soft", sticker: <CherrySticker size={52} /> },
    { label: "Reminders made", value: stats?.reminders, bg: "bg-[#d9ecff]", sticker: <SparklesSticker size={52} /> },
  ]

  return (
    <section
      aria-labelledby="home-stats-title"
      className="mx-auto mt-12 box-content max-w-6xl px-4 md:mt-16 md:px-6"
    >
      <div className="mx-auto max-w-xl text-center">
        <h2 id="home-stats-title" className="font-display text-2xl font-extrabold md:text-3xl">
          TYS so far
        </h2>
        <p className="mt-1 text-ink-soft">What people are keeping track of, right now.</p>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
        {cards.map((card, i) => (
          <div
            key={card.label}
            className={cn(
              "relative flex min-h-36 flex-col justify-end overflow-hidden rounded-3xl border border-line p-4 shadow-(--shadow-card) transition-transform duration-200 md:min-h-44 md:p-5",
              "hover:-translate-y-1 hover:rotate-0",
              i % 2 === 0 ? "md:-rotate-1" : "md:rotate-1",
              card.bg
            )}
          >
            {/* The sticker, stuck on the corner */}
            <span
              aria-hidden="true"
              className={cn("absolute top-3 right-3", i % 2 === 0 ? "rotate-6" : "-rotate-6")}
            >
              {card.sticker}
            </span>
            <dt className="order-2 mt-2 font-bold">{card.label}</dt>
            <dd className="order-1 font-display text-5xl leading-none font-extrabold md:text-6xl">
              {card.value === undefined ? (
                <Skeleton className="h-11 w-20 rounded-xl bg-white/60 md:h-14" />
              ) : (
                <Count to={card.value} />
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
