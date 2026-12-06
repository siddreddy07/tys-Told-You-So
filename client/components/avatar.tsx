"use client"

import { UserRound } from "lucide-react"

import { cn } from "@/lib/utils"
import { useAuthStore } from "@/store/use-auth-store"
import { useUserStore } from "@/store/use-user-store"

/**
 * The one avatar used across the app: the logged-in user's initial, else the local name's, else an icon.
 * Background: the account's saved colour; butter when logged out.
 * (The Pro crown badge and coin flip were removed on purpose; see FRONTEND.md, "Pro is switched off".)
 */
export function Avatar({ className }: { className?: string }) {
  const user = useAuthStore((s) => s.user)
  const name = useUserStore((s) => s.name)
  const initial = (user?.name || name)?.charAt(0)?.toUpperCase()

  return (
    <span
      style={{ backgroundColor: user?.avatarColor }}
      className={cn(
        "grid size-11 shrink-0 place-items-center rounded-full border-2 border-line bg-butter-soft font-display text-lg font-extrabold text-ink",
        className
      )}
    >
      {initial ? initial : <UserRound className="size-5" />}
    </span>
  )
}
