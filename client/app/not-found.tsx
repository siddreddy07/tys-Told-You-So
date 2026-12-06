import type { Metadata } from "next"
import Link from "next/link"

import { TysMark } from "@/components/tys-mark"

export const metadata: Metadata = { title: "Page not found · Told You So" }

const button =
  "flex h-12 items-center justify-center rounded-full px-6 font-bold transition-transform hover:-translate-y-0.5 active:scale-95"

/** Any address the app doesn't have: the keeper, a torn receipt, and the way back. */
export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 pt-6 text-center md:pt-14">
      <div className="animate-[bob_3s_ease-in-out_infinite]">
        <TysMark size={88} priority />
      </div>

      <div className="mt-5 w-full drop-shadow-[0_14px_24px_rgb(38_34_43/0.14)]">
        <div className="receipt rounded-t-3xl bg-white p-5 md:p-7">
          <p className="border-b-2 border-dashed border-line pb-3 text-left font-mono text-xs font-bold text-ink-soft">
            PAGE ... NOT FOUND
          </p>
          <h1 className="mt-4 font-display text-7xl leading-none font-extrabold tracking-tight md:text-8xl">
            404
          </h1>
          <p className="mt-3 font-display text-2xl leading-tight font-extrabold">
            I looked everywhere.
          </p>
          <p className="mx-auto mt-1 max-w-[32ch] text-ink-soft">
            This page isn’t in the drawer. The link may be old, or mistyped.
          </p>
          <p className="mt-5 flex justify-between border-t-2 border-dashed border-line pt-3 font-mono text-sm font-bold">
            <span>PAGES FOUND</span>
            <span>0</span>
          </p>
        </div>
      </div>

      <div className="mt-6 flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
        <Link href="/" className={`${button} bg-ink text-white`}>
          Take me home
        </Link>
        <Link
          href="/my-stuff"
          className={`${button} border-2 border-line bg-white hover:bg-paper-dark`}
        >
          Go to My Stuff
        </Link>
      </div>
    </div>
  )
}
