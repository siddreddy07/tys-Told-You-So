"use client"

import { useEffect } from "react"

import { Skeleton } from "@/components/ui/skeleton"
import { useAuthStore } from "@/store/use-auth-store"
import { useStatsStore } from "@/store/use-stats-store"

const number = (n: number) => n.toLocaleString("en-IN")

/**
 * A few totals for people who haven't signed up: who's using TYS and what they've done.
 * Two across on a phone, four across from tablet up. Nothing shows once you're signed in,
 * or if the numbers can't be loaded.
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

  const items = [
    { label: "People using TYS", value: stats?.people },
    { label: "Active this week", value: stats?.active },
    { label: "Things saved", value: stats?.things },
    { label: "Reminders made", value: stats?.reminders },
  ]

  return (
    <section
      aria-label="TYS so far"
      className="mx-auto mt-10 box-content max-w-6xl px-4 md:mt-14 md:px-6"
    >
      <h2 className="mb-3 font-display text-xl font-extrabold md:text-2xl">TYS so far</h2>
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {items.map((item) => (
          <div key={item.label} className="rounded-3xl border border-line bg-white p-4">
            <dt className="text-sm text-ink-soft">{item.label}</dt>
            <dd className="mt-1 font-display text-3xl leading-none font-extrabold md:text-4xl">
              {item.value === undefined ? (
                <Skeleton className="h-8 w-16 rounded-lg md:h-9" />
              ) : (
                number(item.value)
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
