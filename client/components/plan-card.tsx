"use client"

import { Loader2 } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"

import { api } from "@/lib/api"
import { formatDate } from "@/lib/dates"
import { useAuthStore, type User } from "@/store/use-auth-store"

const button =
  "flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-bold disabled:opacity-70"

// Cancelling Pro takes two taps. The first arms it for this long, then it quietly disarms.
const ARMED_MS = 5000
// A second tap sooner than this is a double-click, not a decision: ignored.
const TOO_FAST_MS = 500

/**
 * Free or Pro, in Settings. "Go Pro" sends the user to Dodo's payment page; Dodo sends
 * them back here with ?subscription_id=…&status=…, and we confirm it with the server.
 */
export function PlanCard({ user }: { user: User }) {
  const load = useAuthStore((s) => s.load)
  const [opening, setOpening] = useState(false)
  const [armedAt, setArmedAt] = useState<number | null>(null)
  const [cancelling, setCancelling] = useState(false)

  // Armed: disarm after ARMED_MS, or on Escape. (Tapping anywhere else disarms through onBlur.)
  useEffect(() => {
    if (armedAt === null || cancelling) return
    const timer = setTimeout(() => setArmedAt(null), ARMED_MS)
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setArmedAt(null)
    window.addEventListener("keydown", onKey)
    return () => {
      clearTimeout(timer)
      window.removeEventListener("keydown", onKey)
    }
  }, [armedAt, cancelling])

  // Back from Dodo: confirm once (React runs effects twice in development), then tidy the URL.
  const confirmed = useRef(false)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const subscriptionId = params.get("subscription_id")
    if (!subscriptionId || confirmed.current) return
    confirmed.current = true
    window.history.replaceState(null, "", window.location.pathname)

    const status = params.get("status")
    if (status && status !== "active") {
      toast.error("The payment didn’t go through. Nothing was charged.")
      return
    }
    toast.promise(
      api("/billing/confirm", { subscriptionId }).then(() => load()),
      {
        loading: "Confirming your payment…",
        success: "You’re Pro now ✨",
        error: (error: Error) => error.message,
      }
    )
  }, [load])

  async function goPro() {
    setOpening(true)
    try {
      const { url } = await api<{ url: string }>("/billing/checkout", {})
      window.location.href = url // Dodo's payment page; the button keeps spinning until it opens
    } catch (error) {
      toast.error((error as Error).message)
      setOpening(false)
    }
  }

  /** First tap arms; a second, deliberate tap (not a double-click) cancels. */
  async function onCancelTap() {
    if (cancelling) return
    if (armedAt === null) {
      setArmedAt(Date.now())
      return
    }
    if (Date.now() - armedAt < TOO_FAST_MS) return
    setCancelling(true)
    try {
      await api("/billing/cancel", {})
      await load()
      toast.success("Done. Pro stays until the month you paid for ends.")
    } catch (error) {
      toast.error((error as Error).message)
    } finally {
      setCancelling(false)
      setArmedAt(null)
    }
  }

  const until = user.proUntil ? formatDate(user.proUntil.slice(0, 10)) : null
  const armed = armedAt !== null

  if (!user.isPro) {
    return (
      <div className="flex items-center gap-3 rounded-3xl border border-line bg-white p-4">
        <p className="min-w-0 flex-1 text-sm">
          <span className="block font-extrabold">Free plan</span>
          <span className="block text-ink-soft">
            Pro: AI reads your bills, more reminders.
          </span>
        </p>
        <button
          type="button"
          onClick={goPro}
          disabled={opening}
          className={`${button} bg-ink text-white`}
        >
          {opening && <Loader2 className="size-4 animate-spin" />}
          {opening ? "Opening…" : "Go Pro · ₹99/mo"}
        </button>
      </div>
    )
  }

  return (
    <div className="rounded-3xl border border-line bg-butter-soft p-4">
      <div className="flex items-center gap-3">
        <p className="min-w-0 flex-1 text-sm">
          <span className="block font-extrabold">Pro ✨</span>
          <span className="block text-ink-soft">
            {!until
              ? "No end date."
              : user.proCancelled
                ? `Until ${until}. It won’t renew.`
                : `Renews on ${until}.`}
          </span>
        </p>
        {until && !user.proCancelled && (
          <button
            type="button"
            onClick={onCancelTap}
            onBlur={() => !cancelling && setArmedAt(null)}
            disabled={cancelling}
            aria-live="polite"
            className={`${button} relative overflow-hidden border-2 transition-colors ${
              armed
                ? "border-[#b42330] bg-[#b42330] text-white"
                : "border-line bg-white"
            }`}
          >
            {cancelling && <Loader2 className="size-4 animate-spin" />}
            {cancelling ? "Cancelling…" : armed ? "Tap again to cancel" : "Cancel Pro"}
            {/* How long it stays armed: a thin bar that runs out. */}
            {armed && !cancelling && (
              <motion.span
                key={armedAt}
                className="absolute bottom-0 left-0 h-0.5 bg-white/70"
                initial={{ width: "100%" }}
                animate={{ width: "0%" }}
                transition={{ duration: ARMED_MS / 1000, ease: "linear" }}
              />
            )}
          </button>
        )}
      </div>
      <AnimatePresence>
        {armed && (
          <motion.p
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden text-sm"
          >
            <span className="block pt-3">
              You keep Pro until {until}. It won’t renew after that.
            </span>
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  )
}
