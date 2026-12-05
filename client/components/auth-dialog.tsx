"use client"

import { Eye, EyeOff, Loader2 } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { CurrencySelect } from "@/components/currency-select"
import { TysMark } from "@/components/tys-mark"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { detectCurrency } from "@/lib/currencies"
import { cn } from "@/lib/utils"
import { useAuthStore } from "@/store/use-auth-store"
import { useUserStore } from "@/store/use-user-store"

const copy = {
  up: {
    title: "Make it official",
    line: "An account keeps your bills safe, even if your phone isn’t.",
    button: "Create account",
    busy: "Creating your account…",
  },
  in: {
    title: "Welcome back",
    line: "Your bills missed you. Probably.",
    button: "Log in",
    busy: "Logging you in…",
  },
}

const field =
  "h-12 w-full rounded-2xl border-2 border-line bg-white px-4 font-bold outline-none placeholder:font-normal placeholder:text-ink-soft/70 focus:border-ink"

/** Sign up and log in, in one dialog. Open it with useAuthStore's setDialogOpen(true). */
export function AuthDialog() {
  const open = useAuthStore((s) => s.dialogOpen)
  const setOpen = useAuthStore((s) => s.setDialogOpen)
  const signUp = useAuthStore((s) => s.signUp)
  const signIn = useAuthStore((s) => s.signIn)
  const localName = useUserStore((s) => s.name)

  const [mode, setMode] = useState<"up" | "in">("up")
  const [busy, setBusy] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  // Filled in from where they are; whatever they leave here is saved as theirs.
  const [currency, setCurrency] = useState(detectCurrency)
  const text = copy[mode]

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const email = String(form.get("email")).trim()
    const password = String(form.get("password"))
    const name = String(form.get("name") ?? "").trim() || undefined

    setBusy(true)
    try {
      if (mode === "up") {
        const user = await signUp({ name, email, password, currency })
        toast.success(`You’re in, ${user.name}. Told you it’d be easy.`)
      } else {
        const user = await signIn({ email, password })
        toast.success(`Welcome back, ${user.name}.`)
      }
    } catch (error) {
      toast.error((error as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !busy && setOpen(next)}>
      <DialogContent className="gap-0 overflow-hidden rounded-[2rem] bg-background p-0 shadow-[0_24px_60px_rgb(38_34_43/0.25)] ring-0 sm:max-w-[25rem]">
        {/* Butter receipt top, torn at the bottom */}
        <div className="receipt bg-butter-soft px-6 pt-6 text-center">
          <TysMark size={64} className="sticker-wiggle mx-auto -rotate-6" />
          <DialogTitle className="mt-3 font-display text-3xl leading-none font-extrabold">
            {text.title}
          </DialogTitle>
          <DialogDescription className="mx-auto mt-2 max-w-[28ch] text-ink-soft">
            {text.line}
          </DialogDescription>
        </div>

        <div className="px-6 pt-4 pb-6">
          <div className="grid grid-cols-2 rounded-full bg-paper-dark p-1">
            {(["up", "in"] as const).map((m) => (
              <button
                key={m}
                type="button"
                disabled={busy}
                onClick={() => setMode(m)}
                aria-pressed={mode === m}
                className={cn(
                  "h-10 rounded-full text-sm font-bold transition-colors",
                  mode === m
                    ? "bg-white shadow-sm"
                    : "text-ink-soft hover:text-ink"
                )}
              >
                {m === "up" ? "New here" : "I have an account"}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="mt-4 space-y-3">
            <fieldset disabled={busy} className="space-y-3 disabled:opacity-70">
              {mode === "up" && (
                <input
                  name="name"
                  defaultValue={localName}
                  maxLength={60}
                  autoComplete="name"
                  placeholder="Your name (optional)"
                  aria-label="Your name"
                  className={field}
                />
              )}
              <input
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder="Email"
                aria-label="Email"
                className={field}
              />
              {mode === "up" && (
                <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-line bg-white py-1 pr-1 pl-4">
                  <span className="text-sm font-bold">Your currency</span>
                  <CurrencySelect
                    value={currency}
                    onChange={setCurrency}
                    className="h-10 border-0 bg-paper-dark"
                  />
                </div>
              )}
              <div className="relative">
                <input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={mode === "up" ? 8 : 1}
                  autoComplete={
                    mode === "up" ? "new-password" : "current-password"
                  }
                  placeholder={
                    mode === "up" ? "Password (8+ characters)" : "Password"
                  }
                  aria-label="Password"
                  className={cn(
                    field,
                    "pr-12 [&[type=password]]:font-[system-ui] [&[type=password]]:tracking-widest"
                  )}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute top-1/2 right-2 grid size-9 -translate-y-1/2 place-items-center rounded-full text-ink-soft hover:bg-paper-dark hover:text-ink"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
            </fieldset>

            <button
              type="submit"
              disabled={busy}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-ink font-bold text-white transition-transform hover:-translate-y-0.5 active:scale-[0.98] disabled:translate-y-0 disabled:opacity-80"
            >
              {busy && <Loader2 className="size-4 animate-spin" />}
              {busy ? text.busy : text.button}
            </button>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  )
}
