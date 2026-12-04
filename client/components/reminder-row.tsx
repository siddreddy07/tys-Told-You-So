"use client"

import { Check, Pause, Play, Undo2 } from "lucide-react"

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

  return (
    <li className="flex items-center gap-2 px-4 py-2.5">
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
                soon && !reminder.paused && "text-ink"
              )}
            >
              {", "}
              {reminder.paused ? "paused" : relativeDays(reminder.due)}
            </span>
          )}
        </p>
      </div>

      {reminder.done ? (
        <button
          type="button"
          onClick={() => toggleDone(reminder.id)}
          aria-label={`Undo: ${reminder.title}`}
          className={cn(iconButton, "border border-line hover:bg-paper-dark")}
        >
          <Undo2 className="size-4" />
          Undo
        </button>
      ) : (
        <>
          <button
            type="button"
            onClick={() => togglePause(reminder.id)}
            aria-pressed={!!reminder.paused}
            aria-label={`${reminder.paused ? "Resume" : "Pause"} ${reminder.title}`}
            title={reminder.paused ? "Resume" : "Pause"}
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-full transition-transform active:scale-95",
              reminder.paused ? "bg-butter-soft" : "bg-paper-dark hover:bg-line"
            )}
          >
            {reminder.paused ? (
              <Play className="size-4 fill-current" />
            ) : (
              <Pause className="size-4 fill-current" />
            )}
          </button>
          <button
            type="button"
            onClick={() => toggleDone(reminder.id)}
            aria-label={`Mark done: ${reminder.title}`}
            className={cn(iconButton, "bg-ink text-white")}
          >
            <Check className="size-4" strokeWidth={3} />
            Done
          </button>
        </>
      )}
    </li>
  )
}
