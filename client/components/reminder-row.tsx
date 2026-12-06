"use client"

import { Check, Loader2, Pause, Play, Undo2 } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { EditReminder } from "@/components/edit-reminder"
import { WarrantyReminder } from "@/components/warranty-reminder"
import { daysUntil, formatDate, relativeDays } from "@/lib/dates"
import { cn } from "@/lib/utils"
import { useRemindersStore, type Reminder } from "@/store/use-reminders-store"

const iconButton =
  "flex h-9 shrink-0 items-center gap-1 rounded-full px-3 text-sm font-bold transition-transform active:scale-95"

/** One compact line: title and date, then Pause/Resume and Done. */
export function ReminderRow({ reminder }: { reminder: Reminder }) {
  const toggleDone = useRemindersStore((s) => s.toggleDone)
  const togglePause = useRemindersStore((s) => s.togglePause)
  const soon = daysUntil(reminder.due) <= 7
  const overdue = daysUntil(reminder.due) < 0 && !reminder.done && !reminder.paused
  // Which change is saving on the server, if any; the row is locked meanwhile.
  const [busy, setBusy] = useState<"done" | "pause" | null>(null)

  async function run(which: "done" | "pause") {
    setBusy(which)
    try {
      if (which === "done") {
        await toggleDone(reminder.id)
        toast.success(reminder.done ? "Back on the list" : "Marked done")
      } else {
        await togglePause(reminder.id)
        toast.success(reminder.paused ? "Reminder resumed" : "Reminder paused")
      }
    } catch (error) {
      toast.error(`Couldn’t save that. ${(error as Error).message}`)
    } finally {
      setBusy(null)
    }
  }

  return (
    <li
      aria-busy={busy !== null}
      className={cn(
        "flex items-center gap-2 px-4 py-2.5 transition-opacity",
        busy && "opacity-70"
      )}
    >
      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "truncate font-extrabold",
            reminder.done && "text-ink-soft line-through"
          )}
        >
          {reminder.title}
        </p>
        <p className="truncate text-sm text-ink-soft">
          {formatDate(reminder.due)}
          {!reminder.done && (
            <span
              className={cn(
                "font-bold",
                soon && !reminder.paused && "text-ink",
                overdue && "text-[#b42330]"
              )}
            >
              {", "}
              {reminder.paused ? "paused" : overdue ? `overdue, ${relativeDays(reminder.due)}` : relativeDays(reminder.due)}
            </span>
          )}
        </p>
      </div>

      {reminder.done ? (
        <button
          type="button"
          onClick={() => run("done")}
          disabled={busy !== null}
          aria-label={`Undo: ${reminder.title}`}
          className={cn(iconButton, "border border-line hover:bg-paper-dark")}
        >
          {busy === "done" ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Undo2 className="size-4" />
          )}
          Undo
        </button>
      ) : (
        <>
          {reminder.kind === "service" ? (
            <EditReminder reminder={reminder} />
          ) : (
            reminder.productId && <WarrantyReminder reminder={reminder} />
          )}
          <button
            type="button"
            onClick={() => run("pause")}
            disabled={busy !== null}
            aria-pressed={!!reminder.paused}
            aria-label={`${reminder.paused ? "Resume" : "Pause"} ${reminder.title}`}
            title={reminder.paused ? "Resume" : "Pause"}
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-full transition-transform active:scale-95",
              reminder.paused ? "bg-butter-soft" : "bg-paper-dark hover:bg-line"
            )}
          >
            {busy === "pause" ? (
              <Loader2 className="size-4 animate-spin" />
            ) : reminder.paused ? (
              <Play className="size-4 fill-current" />
            ) : (
              <Pause className="size-4 fill-current" />
            )}
          </button>
          <button
            type="button"
            onClick={() => run("done")}
            disabled={busy !== null}
            aria-label={`Mark done: ${reminder.title}`}
            className={cn(iconButton, "bg-ink text-white max-sm:size-9 max-sm:justify-center max-sm:px-0")}
          >
            {busy === "done" ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Check className="size-4" strokeWidth={3} />
            )}
            <span className="max-sm:hidden">Done</span>
          </button>
        </>
      )}
    </li>
  )
}
