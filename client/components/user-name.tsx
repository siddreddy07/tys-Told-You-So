"use client"

import { Pencil } from "lucide-react"
import { useState } from "react"

import { ANONYMOUS, useUserStore } from "@/store/use-user-store"

/** The user's name from localStorage. Editable only where `editable` is set (the new-user welcome). */
export function UserName({
  suffix = "",
  editable = false,
}: {
  suffix?: string
  editable?: boolean
}) {
  const name = useUserStore((s) => s.name)
  const setName = useUserStore((s) => s.setName)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState("")

  if (!editable) {
    return (
      <>
        {name || ANONYMOUS}
        {suffix}
      </>
    )
  }

  if (editing) {
    return (
      <input
        autoFocus
        value={draft}
        maxLength={30}
        placeholder="Name"
        aria-label="Your name"
        onChange={(e) => setDraft(e.target.value)}
        onFocus={(e) => e.target.select()}
        onBlur={() => {
          setName(draft)
          setEditing(false)
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur()
          if (e.key === "Escape") setEditing(false)
        }}
        className="min-w-0 rounded-xl border-b-4 border-ink bg-butter-soft px-1 outline-none"
        style={{ width: `${Math.max(draft.length, 4) * 1.2 + 1}ch` }}
      />
    )
  }

  return (
    <button
      type="button"
      onClick={() => {
        setDraft(name)
        setEditing(true)
      }}
      aria-label={`Your name: ${name || ANONYMOUS}. Tap to change.`}
      className="group inline-flex items-baseline gap-1.5 rounded-xl text-left decoration-line decoration-wavy decoration-2 underline-offset-[6px] hover:underline"
    >
      {name || ANONYMOUS}
      {suffix}
      <Pencil className="size-[0.45em] shrink-0 self-center text-ink-soft transition-colors group-hover:text-ink" />
    </button>
  )
}
