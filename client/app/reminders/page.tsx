"use client"

import { SparklesSticker } from "stick-it-up"

import { EmptyState } from "@/components/empty-state"
import { ListCard } from "@/components/list-card"
import { NewReminder } from "@/components/new-reminder"
import { PageHeading } from "@/components/page-heading"
import { ReminderRow } from "@/components/reminder-row"
import { daysUntil } from "@/lib/dates"
import { useAddDrawer } from "@/store/use-add-drawer"
import { useRemindersStore, type Reminder } from "@/store/use-reminders-store"
import { useStuffStore } from "@/store/use-stuff-store"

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
            line={`${open.length} coming up`}
          />
          <NewReminder />
        </div>

        {open.length === 0 && (
          <div className="mt-5">
            <EmptyState
              title="Nothing coming up"
              line={
                hasStuff
                  ? "All quiet. Use + New reminder for services, renewals and the like."
                  : "Add a thing with a warranty and I’ll remind you before it ends."
              }
              action={
                hasStuff
                  ? undefined
                  : {
                      label: "+ Add your first thing",
                      onClick: () => setAddOpen(true),
                    }
              }
            />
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
      </div>
    </div>
  )
}
