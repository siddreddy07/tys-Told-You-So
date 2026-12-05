"use client"

import { Skeleton } from "boneyard-js/react"
import { SparklesSticker } from "stick-it-up"

import { CatSays } from "@/components/cat-says"
import { ListCard } from "@/components/list-card"
import { NewReminder } from "@/components/new-reminder"
import { PageHeading } from "@/components/page-heading"
import { ReminderRow } from "@/components/reminder-row"
import { daysUntil } from "@/lib/dates"
import { cn } from "@/lib/utils"
import { useAddDrawer } from "@/store/use-add-drawer"
import { useAuthStore } from "@/store/use-auth-store"
import {
  reminderUsage,
  useRemindersStore,
  type Reminder,
} from "@/store/use-reminders-store"
import { useStuffStore } from "@/store/use-stuff-store"

/** What the plan allows and how much is used: Free one at a time, Pro 5 new a month. */
function PlanStrip({ reminders }: { reminders: Reminder[] }) {
  const isPro = useAuthStore((s) => s.user?.isPro ?? false)
  const { used, limit, full } = reminderUsage(reminders, isPro)
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-2xl border border-line bg-white/70 px-4 py-2.5 text-sm">
      <span
        className={cn(
          "rounded-full px-2.5 py-0.5 text-xs font-extrabold",
          isPro ? "bg-ink text-white" : "bg-butter-soft"
        )}
      >
        {isPro ? "Pro" : "Free"}
      </span>
      <span className="flex gap-1" aria-hidden>
        {Array.from({ length: limit }, (_, i) => (
          <span
            key={i}
            className={cn(
              "size-2.5 rounded-full border border-ink",
              i < used && "bg-ink"
            )}
          />
        ))}
      </span>
      <span className="font-bold">
        {isPro
          ? `${used} of ${limit} new reminders this month`
          : full
            ? "1 reminder in use. Mark it done to add another."
            : "1 reminder at a time. You can add one."}
      </span>
      <span className="text-ink-soft">Warranty reminders are free.</span>
    </div>
  )
}

function Group({ title, items }: { title: string; items: Reminder[] }) {
  if (items.length === 0) return null
  return (
    <section className="mt-4">
      <h2 className="mb-1.5 font-display text-lg font-extrabold md:text-xl">
        {title}
      </h2>
      <ListCard>
        {items.map((r) => (
          <ReminderRow key={r.id} reminder={r} />
        ))}
      </ListCard>
    </section>
  )
}

export default function RemindersPage() {
  const reminders = useRemindersStore((s) => s.reminders)
  const status = useRemindersStore((s) => s.status)
  const authStatus = useAuthStore((s) => s.status)
  // Waiting for who's signed in, or for their reminders from the server.
  const loading =
    authStatus === "loading" ||
    (authStatus === "signed-in" && status !== "ready")

  const hasStuff = useStuffStore((s) => s.products.length > 0)
  const setAddOpen = useAddDrawer((s) => s.setOpen)
  const open = reminders
    .filter((r) => !r.done)
    .sort((a, b) => a.due.localeCompare(b.due))

  return (
    <div className="mx-auto box-content max-w-6xl px-4 pt-4 md:px-6 md:pt-8">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-end justify-between gap-3">
          <PageHeading
            sticker={<SparklesSticker size={52} peel />}
            title="Reminders"
            line={
              loading
                ? " " // an empty line that keeps its height, so nothing jumps
                : `${open.length} coming up`
            }
          />
          <NewReminder />
        </div>
        {!loading && <PlanStrip reminders={reminders} />}
        {/* Bones captured from the real list (npx boneyard-js build). */}
        <Skeleton name="reminders-list" loading={loading}>
          {/* Nothing coming up: the cat says so, with the next thing to do. */}
          {open.length === 0 && (
            <div className="mt-6">
              <CatSays>
                <p className="font-display text-2xl leading-tight font-extrabold">
                  Nothing coming up
                </p>
                <p className="mt-1 text-ink-soft">
                  {hasStuff
                    ? "All quiet. Add one for a service, a renewal or anything else."
                    : "Add a thing with a warranty and I’ll remind you before it ends."}
                </p>
                <div className="mt-3">
                  {hasStuff ? (
                    <NewReminder label="+ New reminder" />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setAddOpen(true)}
                      className="h-10 rounded-full bg-ink px-4 text-sm font-bold text-white transition-transform active:scale-95"
                    >
                      + Add your first thing
                    </button>
                  )}
                </div>
              </CatSays>
            </div>
          )}
          <Group
            title="This week"
            items={open.filter((r) => daysUntil(r.due) <= 7)}
          />
          <Group
            title="This month"
            items={open.filter(
              (r) => daysUntil(r.due) > 7 && daysUntil(r.due) <= 31
            )}
          />
          <Group
            title="Later"
            items={open.filter((r) => daysUntil(r.due) > 31)}
          />
          <Group title="Done" items={reminders.filter((r) => r.done)} />
        </Skeleton>
      </div>
    </div>
  )
}
