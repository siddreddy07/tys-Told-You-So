"use client"

import { useState } from "react"
import { SparklesSticker } from "stick-it-up"

import { CatSays } from "@/components/cat-says"
import { ListCard } from "@/components/list-card"
import { NewReminder } from "@/components/new-reminder"
import { PageHeading } from "@/components/page-heading"
import { ReminderRow } from "@/components/reminder-row"
import { WarrantyReminder } from "@/components/warranty-reminder"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { daysUntil } from "@/lib/dates"
import { useEnsureLoaded } from "@/lib/use-data-loading"
import { useAuthStore } from "@/store/use-auth-store"
import { useRemindersStore, type Reminder } from "@/store/use-reminders-store"

function Group({ title, items }: { title: string; items: Reminder[] }) {
  if (items.length === 0) return null
  return (
    <section className="mt-4">
      <h2 className="mb-1.5 font-display text-lg font-extrabold md:text-xl">{title}</h2>
      <ListCard>
        {items.map((r) => (
          <ReminderRow key={r.id} reminder={r} />
        ))}
      </ListCard>
    </section>
  )
}

/** One tab's reminders, soonest first, by how close they are, with the finished ones last. */
function Reminders({ items, empty }: { items: Reminder[]; empty: React.ReactNode }) {
  const open = items.filter((r) => !r.done).sort((a, b) => a.due.localeCompare(b.due))
  const done = items.filter((r) => r.done)
  if (items.length === 0) return <>{empty}</>
  return (
    <>
      {open.length === 0 && <p className="mt-4 text-ink-soft">Nothing coming up. All done.</p>}
      <Group title="This week" items={open.filter((r) => daysUntil(r.due) <= 7)} />
      <Group
        title="This month"
        items={open.filter((r) => daysUntil(r.due) > 7 && daysUntil(r.due) <= 31)}
      />
      <Group title="Later" items={open.filter((r) => daysUntil(r.due) > 31)} />
      <Group title="Done" items={done} />
    </>
  )
}

export default function RemindersPage() {
  const reminders = useRemindersStore((s) => s.reminders)
  const status = useRemindersStore((s) => s.status)
  const authStatus = useAuthStore((s) => s.status)
  // Waiting for who's signed in, or for their reminders from the server.
  const loading =
    authStatus === "loading" || (authStatus === "signed-in" && status !== "ready")
  useEnsureLoaded({ reminders: true })

  const [tab, setTab] = useState("services")
  const services = reminders.filter((r) => r.kind === "service")
  const warranty = reminders.filter((r) => r.kind === "warranty")
  const comingUp = (list: Reminder[]) => list.filter((r) => !r.done).length

  return (
    <div className="mx-auto box-content max-w-6xl px-4 pt-4 md:px-6 md:pt-8">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-end justify-between gap-3">
          <PageHeading
            sticker={<SparklesSticker size={52} peel />}
            title="Reminders"
            line={
              loading
                ? " " // an empty line that keeps its height, so nothing jumps
                : `${comingUp(reminders)} coming up`
            }
          />
          {tab === "services" ? <NewReminder /> : <WarrantyReminder />}
        </div>

        {loading ? (
          <div className="mt-4 flex flex-col gap-3">
            <Skeleton className="h-9 w-72 max-w-full rounded-full" />
            <Skeleton className="h-16 rounded-3xl" />
            <Skeleton className="h-16 rounded-3xl" />
          </div>
        ) : (
          <Tabs value={tab} onValueChange={(v) => setTab(String(v))} className="mt-4 gap-0">
            <TabsList className="mx-auto">
              <TabsTrigger value="services">Services · {comingUp(services)}</TabsTrigger>
              <TabsTrigger value="warranty">Warranty · {comingUp(warranty)}</TabsTrigger>
            </TabsList>

            <TabsContent value="services" className="text-base">
              <p className="mt-4 text-ink-soft">
                Your own: a service, a renewal, anything. Edit, pause or delete them any time.
              </p>
              <Reminders
                items={services}
                empty={
                  <div className="mt-4">
                    <CatSays>
                      <p className="font-display text-2xl leading-tight font-extrabold">
                        Nothing coming up
                      </p>
                      <p className="mt-1 text-ink-soft">
                        All quiet. Add one for a service, a renewal or anything else.
                      </p>
                      <div className="mt-3">
                        <NewReminder label="+ New reminder" />
                      </div>
                    </CatSays>
                  </div>
                }
              />
            </TabsContent>

            <TabsContent value="warranty" className="text-base">
              <p className="mt-4 text-ink-soft">
                One per thing, from its warranty end date. Use the pencil to change a date, or
                “+ warranty” to add one.
              </p>
              <Reminders
                items={warranty}
                empty={
                  <p className="mt-6 text-center text-ink-soft">
                    None yet. Tap “+ warranty”, or save a thing with a warranty end date.
                  </p>
                }
              />
            </TabsContent>
          </Tabs>
        )}
      </div>
    </div>
  )
}
