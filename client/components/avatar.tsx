"use client"

import { Crown, UserRound } from "lucide-react"
import { motion, useReducedMotion } from "motion/react"
import { useEffect, useState } from "react"

import { cn } from "@/lib/utils"
import { useAuthStore } from "@/store/use-auth-store"
import { useUserStore } from "@/store/use-user-store"

// Pro: every so often the avatar flips like a coin to a crown, holds, then flips back.
const FIRST_FLIP_MS = 3000
const EVERY_MS = 10000
const HOLD_MS = 2200

/**
 * The one avatar used across the app: the logged-in user's initial, else the local name's, else an icon.
 * Background: the account's saved colour; butter when logged out.
 * Pro: a small crown badge on the corner, and now and then a flip to the crown side.
 * The ring (className: size, border) stays still; only the face turns.
 */
export function Avatar({ className }: { className?: string }) {
  const user = useAuthStore((s) => s.user)
  const name = useUserStore((s) => s.name)
  const initial = (user?.name || name)?.charAt(0)?.toUpperCase()
  const isPro = user?.isPro ?? false

  const reduceMotion = useReducedMotion()
  const [flipped, setFlipped] = useState(false)

  useEffect(() => {
    if (!isPro || reduceMotion) return
    let hold: ReturnType<typeof setTimeout>
    const flip = () => {
      setFlipped(true)
      hold = setTimeout(() => setFlipped(false), HOLD_MS)
    }
    const first = setTimeout(flip, FIRST_FLIP_MS)
    const every = setInterval(flip, EVERY_MS)
    return () => {
      clearTimeout(first)
      clearTimeout(hold)
      clearInterval(every)
    }
  }, [isPro, reduceMotion])

  const face =
    "absolute inset-0 grid place-items-center rounded-full [backface-visibility:hidden]"

  return (
    <span
      className={cn(
        "relative grid size-11 shrink-0 rounded-full border-2 border-line [perspective:400px]",
        className
      )}
    >
      <motion.span
        className="absolute inset-0 [transform-style:preserve-3d]"
        animate={{ rotateY: isPro && flipped ? 180 : 0 }}
        transition={{ type: "spring", stiffness: 160, damping: 14 }}
      >
        {/* Front: the initial */}
        <span
          style={{ backgroundColor: user?.avatarColor }}
          className={cn(face, "bg-butter-soft font-display text-lg font-extrabold text-ink")}
        >
          {initial ? initial : <UserRound className="size-5" />}
        </span>
        {/* Back: the Pro crown */}
        {isPro && (
          <span className={cn(face, "bg-ink [transform:rotateY(180deg)]")}>
            <Crown className="size-5 fill-butter-soft text-butter-soft" />
          </span>
        )}
      </motion.span>

      {isPro && (
        <span
          aria-label="Pro"
          className="absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-full border-2 border-white bg-butter-soft"
        >
          <Crown className="size-2.5 fill-ink text-ink" strokeWidth={2.5} />
        </span>
      )}
    </span>
  )
}
