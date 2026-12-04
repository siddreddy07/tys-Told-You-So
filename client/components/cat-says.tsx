"use client"

import { TysMark } from "./tys-mark"

/** The keeper cat talking to the user in a speech bubble. */
export function CatSays({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-end gap-3 md:gap-4">
      <div className="shrink-0 animate-[bob_3s_ease-in-out_infinite]">
        <TysMark size={80} />
      </div>
      <div className="mb-6 rounded-3xl rounded-bl-md border-2 border-ink bg-white px-5 py-4 shadow-[4px_4px_0_var(--ink)]">
        {children}
      </div>
    </div>
  )
}
