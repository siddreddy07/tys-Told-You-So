"use client"

import { notFound } from "next/navigation"
import { useEffect, useState } from "react"

import { Overview, Usage, type Analytics } from "@/components/admin/analytics"
import { PageHeading } from "@/components/page-heading"
import { Testimonials } from "@/components/testimonials"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { api } from "@/lib/api"
import { useAuthStore } from "@/store/use-auth-store"

const TABS = [
  { value: "overview", label: "Overview" },
  { value: "usage", label: "Usage" },
  { value: "testimonials", label: "Testimonials" },
]

/** Only for admins: a few numbers and graphs, never anyone's own data. Three tabs, one thing each. */
export default function AdminPage() {
  const authStatus = useAuthStore((s) => s.status)
  const isAdmin = useAuthStore((s) => s.user?.userType === "admin")

  const [tab, setTab] = useState("overview")
  const [days, setDays] = useState(30)
  const [data, setData] = useState<Analytics | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  // Asks for the numbers again when the range changes (or "Try again" is pressed).
  // An older answer that arrives late is ignored.
  useEffect(() => {
    if (!isAdmin) return
    let stale = false
    api<Analytics>(`/admin/analytics?days=${days}`)
      .then((result) => {
        if (stale) return
        setData(result)
        setError(null)
      })
      .catch((e: Error) => {
        if (!stale) setError(e.message)
      })
    return () => {
      stale = true
    }
  }, [isAdmin, days, attempt])

  // Anyone else sees the ordinary "page not found", so the page's existence isn't advertised.
  if (authStatus !== "loading" && !isAdmin) notFound()

  const loading = authStatus === "loading" || (!data && !error)

  return (
    <div className="mx-auto box-content max-w-6xl px-4 pt-4 md:px-6 md:pt-8">
      <PageHeading title="Admin" />

      {error ? (
        <div className="mt-4 rounded-3xl border border-line bg-white p-6 text-center">
          <p className="font-extrabold">Couldn’t load the numbers.</p>
          <p className="text-ink-soft">{error}</p>
          <button
            type="button"
            onClick={() => {
              setError(null)
              setAttempt((n) => n + 1)
            }}
            className="mt-3 h-10 rounded-full bg-ink px-5 text-sm font-bold text-white active:scale-95"
          >
            Try again
          </button>
        </div>
      ) : loading || !data ? (
        <div className="mt-4 flex flex-col gap-4">
          <Skeleton className="h-10 w-full rounded-full sm:w-96" />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-28 rounded-3xl" />
            ))}
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Skeleton className="h-72 rounded-3xl" />
            <Skeleton className="h-72 rounded-3xl" />
          </div>
        </div>
      ) : (
        <Tabs value={tab} onValueChange={(v) => setTab(String(v))} className="mt-4 gap-4">
          <TabsList className="mx-auto">
            {TABS.map((t) => (
              <TabsTrigger key={t.value} value={t.value}>
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="overview" className="text-base">
            <Overview data={data} days={days} onDays={setDays} stale={data.days !== days} />
          </TabsContent>
          <TabsContent value="usage" className="text-base">
            <Usage data={data} />
          </TabsContent>
          <TabsContent value="testimonials" className="text-base">
<Testimonials />
          </TabsContent>
        </Tabs>
      )}
    </div>
  )
}
