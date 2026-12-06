"use client"

import { useAddDrawer } from "@/store/use-add-drawer"

import { CatSays } from "./cat-says"
import { UserName } from "./user-name"

/** Home for someone with nothing saved yet: the keeper cat says hello. */
export function Welcome() {
  const setAddOpen = useAddDrawer((s) => s.setOpen)

  return (
    <section className="mx-auto max-w-xl">
      <CatSays>
        <h1 className="font-display text-sm leading-none font-extrabold whitespace-nowrap sm:text-3xl md:text-4xl">
          Hi <UserName suffix="!" editable />
        </h1>
        <p className="mt-1.5 text-ink-soft md:text-lg">
          Drop your bills here. Open the app and I’ll remind you before a
          warranty dies, so you never hear “sorry, it expired last week”.
        </p>
      </CatSays>

      <button
        type="button"
        onClick={() => setAddOpen(true)}
        className="mt-5 flex h-12 w-full items-center justify-center gap-1.5 rounded-full bg-ink px-6 font-bold text-white transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-95 sm:w-fit"
      >
        <span aria-hidden="true" className="text-xl leading-none">
          +
        </span>
        Add your first thing
      </button>

      {/* The brand's one-liner: the joke the name is built on. */}
      <p className="mt-10 font-display text-2xl leading-tight font-extrabold text-ink/25 md:text-3xl">
        Bills fade. Warranties expire.
        <br />I remember. Told you so.
      </p>
    </section>
  )
}
