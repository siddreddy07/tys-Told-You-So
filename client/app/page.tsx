"use client"

import { Skeleton } from "boneyard-js/react"
import Link from "next/link"

import { Footer } from "@/components/footer"
import { HomeStats } from "@/components/home-stats"
import { EmptyState } from "@/components/empty-state"
import { ListCard } from "@/components/list-card"
import { ProductRow } from "@/components/product-row"
import { ReminderRow } from "@/components/reminder-row"
import { Welcome } from "@/components/welcome"
import { daysUntil, warrantyStatus } from "@/lib/dates"
import { useDataLoading, useEnsureLoaded } from "@/lib/use-data-loading"
import { useRemindersStore, type Reminder } from "@/store/use-reminders-store"
import { useStuffStore, type Product } from "@/store/use-stuff-store"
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
  const reminders = useRemindersStore((s) => s.reminders)
  const loading = useDataLoading()
  useEnsureLoaded({ reminders: true })

  return (
    <>
      {/* Only the data part waits; the footer is static, so it's always drawn for real. */}
      <Skeleton name="home" loading={loading}>
        {products.length === 0 ? (
          // New here, nothing saved yet: explain the app instead of showing empty lists.
          <div className="mx-auto box-content max-w-6xl px-4 pt-4 md:px-6 md:pt-8">
            <Welcome />
          </div>
        ) : (
          <Dashboard products={products} reminders={reminders} />
        )}
      </Skeleton>
      {/* For people who haven't signed up: a few totals, right above the footer. */}
      <HomeStats />
      <Footer />
    </>
  )
}

/** The home page once something is saved: what needs a look, and what was added lately. */
function Dashboard({
  products,
  reminders,
}: {
  products: Product[]
  reminders: Reminder[]
}) {
  const endingSoon = products.filter(
    (p) => warrantyStatus(p.warrantyEnds) === "soon"
  ).length
  // A warranty reminder shows once it's within 2 weeks; your own (service) ones, always, soonest first.
  const nextUp = reminders
    .filter((r) => !r.done && (r.kind === "service" || daysUntil(r.due) <= 14))
    .sort((a, b) => a.due.localeCompare(b.due))
    .slice(0, 3)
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
        <p className="mt-2 text-ink-soft md:text-lg">
          You have {products.length} things saved
          {endingSoon > 0
            ? `, and ${endingSoon} ${endingSoon === 1 ? "warranty ends" : "warranties end"} in the next 30 days.`
            : "."}
        </p>

        <div className="mt-6 grid gap-6 md:mt-10 lg:grid-cols-2 lg:gap-8">
          <section className="min-w-0">
            <SectionTitle
              title="Needs a look"
              href="/reminders"
              link="All reminders"
            />
            {nextUp.length > 0 ? (
              <ListCard>
                {nextUp.map((r) => (
                  <ReminderRow key={r.id} reminder={r} />
                ))}
              </ListCard>
            ) : (
              <EmptyState
                title="Nothing needs you right now"
                line="Warranties ending within 2 weeks and your own reminders will show up here."
              />
            )}
          </section>

          <section className="min-w-0">
            <SectionTitle
              title="Recently added"
              href="/my-stuff"
              link="All my stuff"
            />
            {products.length > 0 ? (
              <ListCard>
                {products.slice(0, 4).map((p) => (
                  <ProductRow key={p.id} product={p} />
                ))}
              </ListCard>
            ) : (
              <EmptyState
                title="Nothing saved yet"
                line="Use + Add to save your first thing. A photo of the bill is the quickest way."
              />
            )}
          </section>
        </div>
      </div>
    </>
  )
}
