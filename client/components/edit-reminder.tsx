"use client"

import { Loader2, Pencil } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { DatePicker } from "@/components/date-picker"
import { earliestDue } from "@/components/new-reminder"
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer"
import { formatDate } from "@/lib/dates"
import { useRemindersStore, type Reminder } from "@/store/use-reminders-store"

/**
 * A pencil on one of your own reminders: change what it says or when, or delete it.
 * (The warranty ones follow the warranty date, so they have no pencil.)
 */
export function EditReminder({ reminder }: { reminder: Reminder }) {
  const updateReminder = useRemindersStore((s) => s.updateReminder)
  const deleteReminder = useRemindersStore((s) => s.deleteReminder)

  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState(reminder.title)
  const [due, setDue] = useState(reminder.due)
  const [busy, setBusy] = useState<"save" | "delete" | null>(null)
  const [sure, setSure] = useState(false) // delete needs a second tap

  async function save(event: React.FormEvent) {
    event.preventDefault()
    const newTitle = title.trim()
    if (!newTitle) return toast.error("Write what to remind you about.")
    // Only what changed is sent, so keeping an old date never trips the "a day ahead" rule.
    const changes = {
      ...(newTitle !== reminder.title && { title: newTitle }),
      ...(due !== reminder.due && { due }),
    }
    if (Object.keys(changes).length === 0) return setOpen(false)
    setBusy("save")
    try {
      await updateReminder(reminder.id, changes)
      toast.success("Reminder saved")
      setOpen(false)
    } catch (error) {
      toast.error(`Couldn’t save that. ${(error as Error).message}`)
    } finally {
      setBusy(null)
    }
  }

  async function remove() {
    if (!sure) return setSure(true)
    setBusy("delete")
    try {
      await deleteReminder(reminder.id)
      toast.success("Reminder deleted")
    } catch (error) {
      toast.error(`Couldn’t delete that. ${(error as Error).message}`)
      setBusy(null)
    }
  }

  function openChange(next: boolean) {
    if (busy) return
    setOpen(next)
    if (next) {
      setTitle(reminder.title)
      setDue(reminder.due)
    }
    setSure(false)
  }

  return (
    <>
      <button
        type="button"
        onClick={() => openChange(true)}
        aria-label={`Edit ${reminder.title}`}
        title="Edit"
        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-paper-dark transition-transform hover:bg-line active:scale-95"
      >
        <Pencil className="size-4" />
      </button>

      <Drawer open={open} onOpenChange={openChange} showSwipeHandle>
        <DrawerContent className="bg-background md:inset-x-[max(1rem,calc(50%-18rem))]!">
          <form
            onSubmit={save}
            className="space-y-4 overflow-y-auto px-4 pt-2 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-base md:px-6"
          >
            <DrawerTitle className="font-display text-2xl font-extrabold">
              Edit reminder
            </DrawerTitle>

            <fieldset disabled={busy !== null} className="space-y-4 disabled:opacity-60">
              <div>
                <label htmlFor="edit-rem-title" className="mb-1.5 block font-extrabold">
                  Remind me to
                </label>
                <input
                  id="edit-rem-title"
                  value={title}
                  maxLength={120}
                  onChange={(e) => setTitle(e.target.value)}
                  className="h-12 w-full rounded-2xl border-2 border-line bg-white px-4 outline-none focus:border-ink"
                />
              </div>
              <div>
                <p className="mb-1.5 font-extrabold">When</p>
                <div className="flex">
                  <DatePicker
                    value={due}
                    onChange={setDue}
                    range="future"
                    earliest={earliestDue()}
                    label="Remind me on"
                  />
                </div>
                <p className="mt-1.5 text-sm text-ink-soft">
                  A new date needs at least a day’s notice: {formatDate(earliestDue())} or later.
                </p>
              </div>
            </fieldset>

            <button
              type="submit"
              disabled={busy !== null}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-ink font-bold text-white active:scale-[0.98] disabled:opacity-90"
            >
              {busy === "save" && <Loader2 className="size-4 animate-spin" />}
              {busy === "save" ? "Saving…" : "Save"}
            </button>
            <button
              type="button"
              onClick={remove}
              disabled={busy !== null}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full border-2 border-line font-bold text-[#b42330] disabled:opacity-70"
            >
              {busy === "delete" && <Loader2 className="size-4 animate-spin" />}
              {sure ? "Tap again to delete it for good" : "Delete this reminder"}
            </button>
          </form>
        </DrawerContent>
      </Drawer>
    </>
  )
}
