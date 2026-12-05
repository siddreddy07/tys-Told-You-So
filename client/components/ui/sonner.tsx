"use client"

import { Check, Loader2, X } from "lucide-react"
import { Toaster as Sonner, type ToasterProps } from "sonner"

/**
 * Toasts in the app's own style: a white card with a mint (done) or pink (failed) badge.
 * A butter spinner badge only for waits with no button to show them (e.g. confirming a payment).
 */
const Toaster = (props: ToasterProps) => (
  <Sonner
    {...props}
    icons={{
      success: (
        <span className="grid size-8 place-items-center rounded-full bg-mint-soft">
          <Check className="size-4" strokeWidth={3} />
        </span>
      ),
      error: (
        <span className="grid size-8 place-items-center rounded-full bg-pink-soft">
          <X className="size-4" strokeWidth={3} />
        </span>
      ),
      loading: (
        <span className="grid size-8 place-items-center rounded-full bg-butter-soft">
          <Loader2 className="size-4 animate-spin" strokeWidth={3} />
        </span>
      ),
    }}
    toastOptions={{
      unstyled: true,
      classNames: {
        toast:
          "flex w-full items-center gap-3 rounded-[1.25rem] border border-line bg-white py-2.5 pr-4 pl-2.5 text-ink shadow-[0_14px_30px_rgb(38_34_43/0.16)]",
        icon: "m-0 size-8 shrink-0",
        title: "font-sans text-sm leading-snug font-bold",
        description: "text-sm text-ink-soft",
        error: "border-pink-soft",
      },
    }}
  />
)

export { Toaster }
