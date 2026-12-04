"use client"

import { Check } from "lucide-react"
import Link from "next/link"
import { CherrySticker, CoffeeSticker, SparklesSticker } from "stick-it-up"

import { Footer } from "@/components/footer"
import { TysMark } from "@/components/tys-mark"
import { cn } from "@/lib/utils"
import { useAddDrawer } from "@/store/use-add-drawer"

const features = [
  {
    sticker: <CherrySticker size={44} />,
    title: "Everything you own, in one list",
    line: "Name, price, store and warranty. Find any of it in a second.",
  },
  {
    sticker: <CoffeeSticker size={44} />,
    title: "Bills that don’t fade",
    line: "Photos and PDFs of invoices and warranty cards, linked to the right thing.",
  },
  {
    sticker: <SparklesSticker size={44} />,
    title: "Nagged on time",
    line: "A reminder before each warranty ends, plus your own for services and renewals.",
  },
  {
    sticker: <TysMark size={44} />,
    title: "Every repair, remembered",
    line: "What broke, when it was fixed and what it cost you.",
  },
]

const plans = [
  {
    name: "Free",
    price: "₹0",
    per: "forever",
    items: [
      "Unlimited things",
      "Type in the details yourself",
      "25 bills and warranty cards",
      "Reminders in the app",
      "One email before each warranty ends",
    ],
    cta: null,
  },
  {
    name: "Pro",
    price: "₹99",
    per: "a month, or ₹799 a year",
    items: [
      "Everything in Free",
      "Snap a bill and AI fills everything in, 50 a month",
      "1,000 bills and warranty cards",
      "Emails for every reminder, services and renewals too",
    ],
    cta: "Coming soon",
  },
]

const faqs = [
  {
    q: "Is Free really free?",
    a: "Yes, with no trial and no card. Free covers everything most people need: your list, your bills and a nudge before warranties end.",
  },
  {
    q: "What does the AI in Pro do?",
    a: "You upload one photo or PDF of a bill. It reads the product, store, price, purchase date and warranty, and fills them in. You just check and save.",
  },
  {
    q: "Why are there limits?",
    a: "Every bill the AI reads and every email we send costs us real money. Keeping those small is how Free stays free.",
  },
  {
    q: "What if I use up my 50 AI reads?",
    a: "You can still add things by typing. Your reads refill on the 1st of every month.",
  },
  {
    q: "Where is my data?",
    a: "For now, only on this device. Once accounts arrive, it moves to your private account, so a lost phone doesn’t take your bills with it.",
  },
  {
    q: "Can I take my data with me?",
    a: "Any time. Settings › Download all my data gives you everything in one file.",
  },
]

/** A white card torn off the receipt roll. */
function Receipt({
  className,
  children,
}: {
  className?: string
  children: React.ReactNode
}) {
  return (
    <div className="drop-shadow-[0_14px_24px_rgb(38_34_43/0.14)]">
      <div
        className={cn("receipt rounded-t-3xl bg-white p-5 md:p-7", className)}
      >
        {children}
      </div>
    </div>
  )
}

function SectionTitle({
  id,
  children,
}: {
  id?: string
  children: React.ReactNode
}) {
  return (
    <h2
      id={id}
      className="scroll-mt-6 font-display text-3xl leading-tight font-extrabold tracking-tight md:text-5xl"
    >
      {children}
    </h2>
  )
}

export default function AboutPage() {
  const setAddOpen = useAddDrawer((s) => s.setOpen)

  return (
    <>
      <div className="mx-auto box-content max-w-6xl px-4 pt-6 md:px-6 md:pt-10">
        {/* Hero */}
        <section className="mx-auto max-w-3xl text-center">
          <TysMark size={96} className="mx-auto -rotate-6" priority />
          <h1 className="mt-5 font-display text-4xl leading-[1.05] font-extrabold tracking-tight md:text-6xl">
            Keep every bill.
            <br />
            Never miss a free repair.
          </h1>
          <p className="mx-auto mt-4 max-w-[46ch] text-lg text-ink-soft">
            Told You So is a small app for the things you own: what you paid,
            where the bill is and how long it’s covered. It nags you before a
            warranty ends, while the repair is still free.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="h-12 rounded-full bg-ink px-6 font-bold text-white transition-transform hover:-translate-y-0.5 active:scale-95"
            >
              + Add your first thing
            </button>
            <Link
              href="#pricing"
              className="h-12 rounded-full border-2 border-ink bg-white px-6 leading-[2.75rem] font-bold transition-colors hover:bg-butter-soft"
            >
              See pricing
            </Link>
          </div>
        </section>

        {/* What it does, printed like a receipt */}
        <section className="mx-auto mt-20 grid max-w-5xl items-center gap-8 md:mt-28 md:grid-cols-[1fr_1.2fr] md:gap-14">
          <div>
            <SectionTitle>Four jobs, done for you</SectionTitle>
            <p className="mt-3 max-w-[38ch] text-lg text-ink-soft">
              Shops ask for the bill. Warranties end quietly. TYS handles both,
              so you don’t have to remember.
            </p>
          </div>
          <Receipt>
            <p className="border-b-2 border-dashed border-line pb-3 font-mono text-xs font-bold text-ink-soft">
              WHAT YOU GET
            </p>
            <ul className="divide-y-2 divide-dashed divide-line">
              {features.map((f) => (
                <li key={f.title} className="flex items-center gap-4 py-4">
                  <span className="shrink-0">{f.sticker}</span>
                  <span>
                    <span className="block font-display text-lg font-extrabold">
                      {f.title}
                    </span>
                    <span className="block text-ink-soft">{f.line}</span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="flex justify-between border-t-2 border-dashed border-line pt-3 font-mono text-sm font-bold">
              <span>TOTAL HASSLE</span>
              <span>₹0</span>
            </p>
          </Receipt>
        </section>

        {/* Pricing */}
        <section className="mx-auto mt-20 max-w-4xl md:mt-28">
          <div className="text-center">
            <SectionTitle id="pricing">
              Free does the job. Pro does it for you.
            </SectionTitle>
            <p className="mx-auto mt-3 max-w-[44ch] text-lg text-ink-soft">
              Pro is for people who’d rather snap a photo than type.
            </p>
          </div>
          <div className="mt-10 grid items-start gap-6 md:grid-cols-2">
            {plans.map((p) => {
              const pro = p.name === "Pro"
              return (
                <Receipt key={p.name} className={cn(pro && "bg-butter-soft")}>
                  <div className="flex items-baseline justify-between">
                    <p className="font-display text-2xl font-extrabold">
                      {p.name}
                    </p>
                    {pro && (
                      <span className="rounded-full bg-ink px-3 py-1 text-xs font-bold text-white">
                        Most helpful
                      </span>
                    )}
                  </div>
                  <p className="mt-3">
                    <span className="font-display text-5xl font-extrabold">
                      {p.price}
                    </span>{" "}
                    <span className="text-ink-soft">{p.per}</span>
                  </p>
                  <ul className="mt-5 space-y-2.5 border-t-2 border-dashed border-ink/15 pt-5">
                    {p.items.map((item) => (
                      <li key={item} className="flex gap-2.5">
                        <Check
                          className="mt-1 size-4 shrink-0"
                          strokeWidth={3}
                        />
                        {item}
                      </li>
                    ))}
                  </ul>
                  {p.cta ? (
                    <button
                      type="button"
                      disabled
                      className="mt-6 h-12 w-full rounded-full bg-ink font-bold text-white opacity-60"
                    >
                      {p.cta}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setAddOpen(true)}
                      className="mt-6 h-12 w-full rounded-full border-2 border-ink font-bold transition-colors hover:bg-paper-dark"
                    >
                      Start for free
                    </button>
                  )}
                </Receipt>
              )
            })}
          </div>
        </section>

        {/* FAQ */}
        <section className="mx-auto mt-20 max-w-3xl md:mt-28">
          <SectionTitle id="faq">Questions people ask</SectionTitle>
          <div className="mt-6 divide-y divide-line rounded-3xl border border-line bg-white">
            {faqs.map((f) => (
              <details key={f.q} className="group px-5 md:px-6">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-display text-lg font-extrabold [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span
                    aria-hidden="true"
                    className="grid size-8 shrink-0 place-items-center rounded-full bg-paper-dark text-xl leading-none transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="-mt-1 pb-5 text-ink-soft">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* About us: who actually made it */}
        <section className="mx-auto mt-20 max-w-3xl md:mt-28">
          <SectionTitle id="us">About us</SectionTitle>
          <p className="mt-4 text-lg">
            Told You So is made by siddreddy07, built together with Claude.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            {[
              {
                logo: "/logos/github.svg",
                label: "siddreddy07",
                href: "https://github.com/siddreddy07",
              },
              {
                logo: "/logos/claude.svg",
                label: "Claude",
                href: "https://claude.ai",
              },
            ].map((p) => (
              <a
                key={p.label}
                href={p.href}
                target="_blank"
                rel="noreferrer"
                className="flex h-12 items-center gap-2.5 rounded-full border-2 border-line bg-white pr-5 pl-3 font-bold transition-colors hover:border-ink"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.logo} alt="" width={24} height={24} />
                {p.label}
              </a>
            ))}
          </div>
        </section>
      </div>

      <Footer />
    </>
  )
}
