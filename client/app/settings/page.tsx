"use client"

import { Skeleton } from "boneyard-js/react"
import { Loader2 } from "lucide-react"
import Link from "next/link"
import { useEffect, useState } from "react"
import { toast } from "sonner"

import { Avatar } from "@/components/avatar"
import { CurrencySelect } from "@/components/currency-select"
import { PageHeading } from "@/components/page-heading"
import { api } from "@/lib/api"
import { currencyOrGuess } from "@/lib/currencies"
import { todayISO } from "@/lib/dates"
import { cn } from "@/lib/utils"
import { useAuthStore } from "@/store/use-auth-store"
import { useDocumentsStore } from "@/store/use-documents-store"
import { useRemindersStore } from "@/store/use-reminders-store"
import { useStuffStore } from "@/store/use-stuff-store"
import { useTestimonialsStore, type Testimonial } from "@/store/use-testimonials-store"
import { useUserStore } from "@/store/use-user-store"

const card = "rounded-3xl border border-line bg-white p-4"

export default function SettingsPage() {
  const name = useUserStore((s) => s.name)
  const setName = useUserStore((s) => s.setName)

  const user = useAuthStore((s) => s.user)
  const authStatus = useAuthStore((s) => s.status)
  const openAuth = useAuthStore((s) => s.setDialogOpen)
  const signOut = useAuthStore((s) => s.signOut)
  const setCurrency = useAuthStore((s) => s.setCurrency)

  /** Picking a currency (or saving the location's) makes it the user's own, everywhere. */
  function saveCurrency(currency: string) {
    setCurrency(currency)
      .then(() => toast.success(`Currency saved: ${currency}.`))
      .catch((error: Error) => toast.error(error.message))
  }
  const [loggingOut, setLoggingOut] = useState(false)

  async function logOut() {
    setLoggingOut(true)
    try {
      await signOut()
      toast.success("Logged out. Your stuff on this device stays put.")
    } catch (error) {
      toast.error((error as Error).message)
    } finally {
      setLoggingOut(false)
    }
  }

  // The one testimonial a person can leave. undefined = still checking, null = hasn't left one.
  const [note, setNote] = useState<{ description: string } | null>()
  const [noteDraft, setNoteDraft] = useState("")
  const [sendingNote, setSendingNote] = useState(false)

  useEffect(() => {
    if (authStatus !== "signed-in") return
    api<{ testimonial: { description: string } | null }>("/testimonials/mine")
      .then((r) => setNote(r.testimonial))
      .catch(() => setNote(undefined))
  }, [authStatus])

  async function sendNote() {
    setSendingNote(true)
    try {
      const r = await api<{ testimonial: Testimonial }>("/testimonials", {
        description: noteDraft,
      })
      setNote(r.testimonial)
      useTestimonialsStore.getState().add(r.testimonial) // already there when About opens
      toast.success("Thank you! It’s on the About page now.")
    } catch (error) {
      toast.error((error as Error).message)
    } finally {
      setSendingNote(false)
    }
  }

  const [draft, setDraft] = useState<string>()
  const [confirmWipe, setConfirmWipe] = useState(false)

  const [exporting, setExporting] = useState(false)

  /** Asks the server for everything the account has, then saves it as a .json file. */
  async function exportData() {
    if (authStatus !== "signed-in") {
      openAuth(true)
      return
    }
    setExporting(true)
    try {
      const data = await api<unknown>("/data")
      const link = document.createElement("a")
      link.href = URL.createObjectURL(
        new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })
      )
      link.download = `told-you-so-${todayISO()}.json`
      link.click()
      URL.revokeObjectURL(link.href)
      toast.success("Your data is downloaded.")
    } catch (error) {
      toast.error((error as Error).message)
    } finally {
      setExporting(false)
    }
  }

  const [wiping, setWiping] = useState(false)

  /** Deletes everything saved on the server (things, bills, repairs, reminders). The account stays. */
  async function wipe() {
    setWiping(true)
    try {
      if (authStatus === "signed-in") await api("/data", undefined, "DELETE")
      useStuffStore.setState({ products: [] })
      useDocumentsStore.setState({ documents: [], total: 0 })
      useRemindersStore.setState({ reminders: [] })
      setConfirmWipe(false)
      toast.success("All your data is deleted. Your account is still here.")
    } catch (error) {
      toast.error((error as Error).message)
    } finally {
      setWiping(false)
    }
  }

  return (
    <div className="mx-auto box-content max-w-6xl px-4 pt-4 md:px-6 md:pt-8">
      <div className="mx-auto max-w-xl space-y-3">
        <PageHeading title="Settings" />

        {/* Account */}
        <Skeleton name="settings-account" loading={authStatus === "loading"}>
          {authStatus === "signed-in" && user ? (
            <div className={cn(card, "flex items-center gap-3")}>
              <Avatar />
              <p className="min-w-0 flex-1 text-sm">
                <span className="block font-extrabold">Signed in</span>
                <span className="block truncate text-ink-soft">
                  {user.email}
                </span>
              </p>
              <button
                type="button"
                onClick={logOut}
                disabled={loggingOut}
                className="flex h-10 shrink-0 items-center gap-2 rounded-full border-2 border-line px-4 text-sm font-bold hover:bg-paper-dark disabled:opacity-70"
              >
                {loggingOut && <Loader2 className="size-4 animate-spin" />}
                {loggingOut ? "Logging out…" : "Log out"}
              </button>
            </div>
          ) : (
            <div className={cn(card, "flex items-center gap-3 bg-butter-soft")}>
              <p className="min-w-0 flex-1 text-sm">
                <span className="font-extrabold">
                  Saved on this device only.
                </span>{" "}
                Sign up so a lost phone doesn’t take your bills with it.
              </p>
              <button
                type="button"
                disabled={authStatus === "loading"}
                onClick={() => openAuth(true)}
                className="h-10 shrink-0 rounded-full bg-ink px-4 text-sm font-bold text-white disabled:opacity-60"
              >
                Sign up
              </button>
            </div>
          )}
        </Skeleton>

        {user?.userType === "admin" && (
          <Link
            href="/admin"
            className={cn(card, "flex h-14 items-center justify-between font-bold hover:bg-paper-dark")}
          >
            Admin dashboard
            <span aria-hidden="true">→</span>
          </Link>
        )}

        <div className={card}>
          <label
            htmlFor="settings-name"
            className="mb-1.5 block font-extrabold"
          >
            Your name
          </label>
          <input
            id="settings-name"
            value={draft ?? name}
            maxLength={30}
            placeholder="Anonymous"
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => {
              if (draft !== undefined) setName(draft)
              setDraft(undefined)
            }}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            className="h-11 w-full rounded-2xl border-2 border-line px-4 outline-none focus:border-ink"
          />
        </div>

        {authStatus === "signed-in" && user && (
          <div className={cn(card, "flex items-center gap-3")}>
            <p className="min-w-0 flex-1 text-sm">
              <span className="block font-extrabold">Your currency</span>
              <span className="block text-ink-soft">
                {user.currency
                  ? "Saved. prices and repair costs start in this one."
                  : "From your location, not saved yet."}
              </span>
            </p>
            <CurrencySelect
              value={currencyOrGuess(user.currency)}
              onChange={saveCurrency}
            />
            {!user.currency && (
              <button
                type="button"
                onClick={() => saveCurrency(currencyOrGuess(null))}
                className="h-12 shrink-0 rounded-2xl bg-ink px-4 text-sm font-bold text-white active:scale-95"
              >
                Save
              </button>
            )}
          </div>
        )}

        {authStatus === "signed-in" && note !== undefined && (
          <div className={card}>
            <p className="font-extrabold">Leave a note</p>
            {note ? (
              <>
                <p className="mt-1 text-sm text-ink-soft">
                  Thank you! This is on the About page. It can’t be changed.
                </p>
                <p className="mt-2 rounded-2xl bg-butter-soft p-3 text-sm">“{note.description}”</p>
              </>
            ) : (
              <>
                <p className="mt-1 text-sm text-ink-soft">
                  One note, shown on the About page with your first name. It can’t be changed after.
                </p>
                <textarea
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  maxLength={300}
                  rows={3}
                  placeholder="What did TYS do for you?"
                  aria-label="Your note"
                  className="mt-2 w-full resize-none rounded-2xl border-2 border-line p-3 outline-none focus:border-ink"
                />
                <div className="mt-2 flex items-center justify-between gap-3">
                  <span className="text-xs text-ink-soft">{noteDraft.length}/300</span>
                  <button
                    type="button"
                    onClick={sendNote}
                    disabled={sendingNote || !noteDraft.trim()}
                    className="flex h-10 items-center gap-2 rounded-full bg-ink px-5 text-sm font-bold text-white active:scale-95 disabled:opacity-60"
                  >
                    {sendingNote && <Loader2 className="size-4 animate-spin" />}
                    Post my note
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        <div className={cn(card, "divide-y divide-line py-1")}>
          <button
            type="button"
            onClick={exportData}
            disabled={exporting}
            className="flex h-12 w-full items-center justify-between font-bold disabled:opacity-70"
          >
            {exporting ? "Getting your data…" : "Download all my data"}
            {exporting ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <span className="text-sm font-normal text-ink-soft">.json</span>
            )}
          </button>
          {confirmWipe ? (
            <div className="py-3">
              <p className="font-extrabold">
                Delete all your data?
              </p>
              <p className="text-sm text-ink-soft">
                Things, bills, reminders and repairs. Your account stays. This
                can’t be undone.
              </p>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={wipe}
                  disabled={wiping}
                  className="flex h-10 items-center gap-2 rounded-full bg-[#b42330] px-4 text-sm font-bold text-white disabled:opacity-70"
                >
                  {wiping && <Loader2 className="size-4 animate-spin" />}
                  {wiping ? "Deleting…" : "Yes, delete it all"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmWipe(false)}
                  disabled={wiping}
                  className="h-10 rounded-full border-2 border-line px-4 text-sm font-bold"
                >
                  Keep it
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmWipe(true)}
              className="flex h-12 w-full items-center font-bold text-[#b42330]"
            >
              Delete all my data
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
