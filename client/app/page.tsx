"use client"

import Link from "next/link"

import { Footer } from "@/components/footer"
import { HomeStats } from "@/components/home-stats"
import { EmptyState } from "@/components/empty-state"
import { HomeCarousel } from "@/components/home-carousel"
import { ListCard } from "@/components/list-card"
import { ProductRow } from "@/components/product-row"
import { ReminderRow } from "@/components/reminder-row"
import { Skeleton as Block } from "@/components/ui/skeleton"
import { Welcome } from "@/components/welcome"
import { daysUntil, warrantyStatus } from "@/lib/dates"
import { useDataLoading, useEnsureLoaded } from "@/lib/use-data-loading"
import { useRemindersStore } from "@/store/use-reminders-store"
import { useStuffStore } from "@/store/use-stuff-store"
import { UserName } from "@/components/user-name"

function SectionTitle({
  title,
  href,
  link,
}: {
  title: string
  href: string
  link: string
}) {
  return (
    <div className="mb-2 flex items-baseline justify-between gap-3">
      <h2 className="font-display text-xl font-extrabold md:text-2xl">
        {title}
      </h2>
      <Link
        href={href}
        className="text-sm font-bold text-ink-soft underline underline-offset-4 hover:text-ink"
      >
        {link}
      </Link>
    </div>
  )
}

export default function HomePage() {
  const products = useStuffStore((s) => s.products)
  const loading = useDataLoading()

  return (
    <>
      {/* Nothing saved once we know: explain the app. Otherwise each section loads and shows itself. */}
      {!loading && products.length === 0 ? (
        <div className="mx-auto box-content max-w-6xl px-4 pt-4 md:px-6 md:pt-8">
          <Welcome />
        </div>
      ) : (
        <Dashboard />
      )}
      {/* For people who haven't signed up: a few totals, right above the footer. */}
      <HomeStats />
      <Footer />
    </>
  )
}

/** Warranties ending in the next 30 days, just below "Needs a look". Worked out from the things already loaded, so it costs no request. */
function EndingSoon() {
  const loading = useDataLoading()
  const products = useStuffStore((s) => s.products)
  const soon = products
    .filter((p) => warrantyStatus(p.warrantyEnds) === "soon")
    .sort((a, b) => a.warrantyEnds!.localeCompare(b.warrantyEnds!))
    .slice(0, 5)
  if (!loading && soon.length === 0) return null
  return (
    <section className="mt-6">
      <SectionTitle title="Ending soon" href="/my-stuff?filter=soon" link="See all" />
      {loading ? (
        <RowsSkeleton />
      ) : (
        <HomeCarousel>
          {soon.map((p) => (
            <ProductRow key={p.id} product={p} />
          ))}
        </HomeCarousel>
      )}
    </section>
  )
}

/** Grey placeholder rows while a section's data is on the way. */
function RowsSkeleton({ rows = 2 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-2">
      {Array.from({ length: rows }, (_, i) => (
        <Block key={i} className="h-16 rounded-3xl" />
      ))}
    </div>
  )
}

/** Reminders: the next 5 open ones, as a carousel. A warranty reminder counts once it's within 2 weeks; your own, always. Loads only the reminders. */
function NeedsALook() {
  useEnsureLoaded({ reminders: true })
  const reminders = useRemindersStore((s) => s.reminders)
  const loading = useRemindersStore((s) => s.status) !== "ready" // its own skeleton, its own request
  const nextUp = reminders
    .filter((r) => !r.done && (r.kind === "service" || daysUntil(r.due) <= 14))
    .sort((a, b) => a.due.localeCompare(b.due))
    .slice(0, 5)
  return (
    <section>
      <SectionTitle title="Needs a look" href="/reminders" link="All reminders" />
      {loading ? (
        <RowsSkeleton />
      ) : nextUp.length > 0 ? (
        <HomeCarousel>
          {nextUp.map((r) => (
            <ReminderRow key={r.id} reminder={r} />
          ))}
        </HomeCarousel>
      ) : (
        <EmptyState
          title="Nothing needs you right now"
          line="Warranties ending within 2 weeks and your own reminders will show up here."
        />
      )}
    </section>
  )
}

/** The latest 4 things saved. */
function RecentlyAdded() {
  const loading = useDataLoading()
  const products = useStuffStore((s) => s.products)
  return (
    <section className="min-w-0">
      <SectionTitle title="Recently added" href="/my-stuff" link="All my stuff" />
      {loading ? (
        <RowsSkeleton rows={3} />
      ) : (
        <ListCard>
          {products.slice(0, 4).map((p) => (
            <ProductRow key={p.id} product={p} />
          ))}
        </ListCard>
      )}
    </section>
  )
}

/** The home page once something is saved: what needs a look, and what was added lately. */
function Summary() {
  const loading = useDataLoading()
  const products = useStuffStore((s) => s.products)
  const endingSoon = products.filter(
    (p) => warrantyStatus(p.warrantyEnds) === "soon"
  ).length
  if (loading) return <Block className="mt-2 h-6 w-72 max-w-full" />
  return (
    <p className="mt-2 text-ink-soft md:text-lg">
      You have {products.length} things saved
      {endingSoon > 0 ? (
        <>
          , and{" "}
          <Link href="/my-stuff?filter=soon" className="font-bold text-ink underline underline-offset-4">
            {endingSoon} {endingSoon === 1 ? "warranty ends" : "warranties end"} in the next 30 days
          </Link>
          .
        </>
      ) : (
        "."
      )}
    </p>
  )
}

function Dashboard() {  // A warranty reminder shows once it's within 2 weeks; your own (service) ones, always, soonest first.
  const today = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  })

  return (
    <>
      <div className="mx-auto box-content max-w-6xl px-4 pt-4 md:px-6 md:pt-8">
        <p
          suppressHydrationWarning
          className="w-fit text-sm font-bold text-ink-soft md:text-base"
        >
          {today}
        </p>
        <h1 className="mt-1 w-fit font-display text-4xl leading-none font-extrabold tracking-tight md:text-6xl">
          <UserName suffix="’s things" />
        </h1>
        <Summary />

        <div className="mt-6 grid gap-6 md:mt-10 lg:grid-cols-2 lg:gap-8">
          <div className="min-w-0">
            <NeedsALook />
            <EndingSoon />
          </div>
          <RecentlyAdded />
        </div>
      </div>
    </>
  )
}
