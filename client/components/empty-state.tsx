"use client"

import { TysMark } from "./tys-mark"

/** The keeper shows up when a list is empty, with one line and (optionally) the next thing to do. */
export function EmptyState({
  title,
  line,
  action,
}: {
  title: string
  line: string
  action?: { label: string; onClick: () => void }
}) {
  return (
    <div className="flex flex-col items-center rounded-3xl border border-dashed border-line bg-white/60 px-6 py-8 text-center">
      <TysMark size={64} />
      <p className="mt-3 text-lg font-extrabold">{title}</p>
      <p className="mt-1 max-w-[36ch] text-ink-soft">{line}</p>
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className="mt-4 h-11 rounded-full bg-ink px-5 font-bold text-white transition-transform active:scale-95"
        >
          {action.label}
        </button>
      )}
    </div>
  )
}
