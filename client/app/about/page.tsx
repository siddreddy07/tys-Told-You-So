"use client"

import { Check } from "lucide-react"
import {
  AnimatePresence,
  motion,
  MotionConfig,
  type Variants,
} from "motion/react"
import Link from "next/link"
import { useState } from "react"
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

// Each block fades up into place; a parent shows its children one after another.
const fadeUp: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
  },
}
const stagger: Variants = { show: { transition: { staggerChildren: 0.09 } } }

// The same soft spring for every hover lift and press.
const spring = { type: "spring", stiffness: 400, damping: 25 } as const
const lift = {
  whileHover: { y: -3 },
  whileTap: { scale: 0.96 },
  transition: spring,
}

/** A section that plays its children in as it scrolls into view, once. */
function Reveal({
  className,
  children,
}: {
  className?: string
  children: React.ReactNode
}) {
  return (
    <motion.section
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.2 }}
      variants={stagger}
    >
      {children}
    </motion.section>
  )
}

/** One FAQ row that opens and closes smoothly. */
function Faq({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false)
  return (
    <motion.div variants={fadeUp} className="px-5 md:px-6">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="group flex w-full cursor-pointer items-center justify-between gap-4 py-4 text-left font-display text-lg font-extrabold"
      >
        {q}
        <motion.span
          aria-hidden="true"
          animate={{ rotate: open ? 45 : 0 }}
          transition={spring}
          className="grid size-8 shrink-0 place-items-center rounded-full bg-paper-dark text-xl leading-none transition-colors group-hover:bg-butter-soft"
        >
          +
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <p className="-mt-1 pb-5 text-ink-soft">{a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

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
    <motion.h2
      id={id}
      variants={fadeUp}
      className="scroll-mt-6 font-display text-3xl leading-tight font-extrabold tracking-tight md:text-5xl"
    >
      {children}
    </motion.h2>
  )
}

export default function AboutPage() {
  const setAddOpen = useAddDrawer((s) => s.setOpen)

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto box-content max-w-6xl px-4 pt-6 md:px-6 md:pt-10">
        {/* Hero */}
        <motion.section
          className="mx-auto max-w-3xl text-center"
          initial="hidden"
          animate="show"
          variants={stagger}
        >
          {/* The cat pops in, then gives a little tilt when you hover it. */}
          <motion.div
            className="mx-auto w-fit"
            variants={{
              hidden: { opacity: 0, scale: 0.6, rotate: -20 },
              show: {
                opacity: 1,
                scale: 1,
                rotate: -6,
                transition: { type: "spring", bounce: 0.5 },
              },
            }}
            whileHover={{ rotate: 6, scale: 1.08 }}
          >
            <TysMark size={96} priority />
          </motion.div>
          <motion.h1
            variants={fadeUp}
            className="mt-5 font-display text-4xl leading-[1.05] font-extrabold tracking-tight md:text-6xl"
          >
            Keep every bill.
            <br />
            Never miss a free repair.
          </motion.h1>
          <motion.p
            variants={fadeUp}
            className="mx-auto mt-4 max-w-[46ch] text-lg text-ink-soft"
          >
            Told You So is a small app for the things you own: what you paid,
            where the bill is and how long it’s covered. It nags you before a
            warranty ends, while the repair is still free.
          </motion.p>
          <motion.div
            variants={fadeUp}
            className="mt-6 flex flex-wrap justify-center gap-3"
          >
            <motion.button
              type="button"
              onClick={() => setAddOpen(true)}
              {...lift}
              className="h-12 rounded-full bg-ink px-6 font-bold text-white"
            >
              + Add your first thing
            </motion.button>
            <motion.div {...lift}>
              <Link
                href="#pricing"
                className="block h-12 rounded-full border-2 border-ink bg-white px-6 leading-[2.75rem] font-bold transition-colors hover:bg-butter-soft"
              >
                See pricing
              </Link>
            </motion.div>
          </motion.div>
        </motion.section>

        {/* What it does, printed like a receipt */}
        <Reveal className="mx-auto mt-20 grid max-w-5xl items-center gap-8 md:mt-28 md:grid-cols-[1fr_1.2fr] md:gap-14">
          <div>
            <SectionTitle>Four jobs, done for you</SectionTitle>
            <motion.p
              variants={fadeUp}
              className="mt-3 max-w-[38ch] text-lg text-ink-soft"
            >
              Shops ask for the bill. Warranties end quietly. TYS handles both,
              so you don’t have to remember.
            </motion.p>
          </div>
          <motion.div variants={fadeUp}>
            <Receipt>
              <p className="border-b-2 border-dashed border-line pb-3 font-mono text-xs font-bold text-ink-soft">
                WHAT YOU GET
              </p>
              <motion.ul
                className="divide-y-2 divide-dashed divide-line"
                variants={stagger}
              >
                {features.map((f) => (
                  <motion.li
                    key={f.title}
                    variants={fadeUp}
                    whileHover="hover"
                    className="flex items-center gap-4 py-4"
                  >
                    {/* Hovering a row makes its sticker hop. */}
                    <motion.span
                      className="shrink-0"
                      variants={{ hover: { rotate: -10, scale: 1.15, y: -2 } }}
                      transition={spring}
                    >
                      {f.sticker}
                    </motion.span>
                    <span>
                      <span className="block font-display text-lg font-extrabold">
                        {f.title}
                      </span>
                      <span className="block text-ink-soft">{f.line}</span>
                    </span>
                  </motion.li>
                ))}
              </motion.ul>
              <p className="flex justify-between border-t-2 border-dashed border-line pt-3 font-mono text-sm font-bold">
                <span>TOTAL HASSLE</span>
                <span>₹0</span>
              </p>
            </Receipt>
          </motion.div>
        </Reveal>

        {/* Pricing */}
        <Reveal className="mx-auto mt-20 max-w-4xl md:mt-28">
          <div className="text-center">
            <SectionTitle id="pricing">
              Free does the job. Pro does it for you.
            </SectionTitle>
            <motion.p
              variants={fadeUp}
              className="mx-auto mt-3 max-w-[44ch] text-lg text-ink-soft"
            >
              Pro is for people who’d rather snap a photo than type.
            </motion.p>
          </div>
          <motion.div
            variants={stagger}
            className="mt-10 grid items-start gap-6 md:grid-cols-2"
          >
            {plans.map((p) => {
              const pro = p.name === "Pro"
              return (
                <motion.div
                  key={p.name}
                  variants={fadeUp}
                  whileHover={{ y: -6 }}
                  transition={spring}
                >
                  <Receipt className={cn(pro && "bg-butter-soft")}>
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
                      <motion.button
                        type="button"
                        onClick={() => setAddOpen(true)}
                        whileTap={{ scale: 0.96 }}
                        className="mt-6 h-12 w-full rounded-full border-2 border-ink font-bold transition-colors hover:bg-paper-dark"
                      >
                        Start for free
                      </motion.button>
                    )}
                  </Receipt>
                </motion.div>
              )
            })}
          </motion.div>
        </Reveal>

        {/* FAQ */}
        <Reveal className="mx-auto mt-20 max-w-3xl md:mt-28">
          <SectionTitle id="faq">Questions people ask</SectionTitle>
          <motion.div
            variants={stagger}
            className="mt-6 divide-y divide-line rounded-3xl border border-line bg-white"
          >
            {faqs.map((f) => (
              <Faq key={f.q} q={f.q} a={f.a} />
            ))}
          </motion.div>
        </Reveal>

        {/* About us: who actually made it */}
        <Reveal className="mx-auto mt-20 max-w-3xl md:mt-28">
          <SectionTitle id="us">About us</SectionTitle>
          <motion.p variants={fadeUp} className="mt-4 text-lg">
            Told You So is made by siddreddy07, built together with Claude.
          </motion.p>
          <motion.div variants={fadeUp} className="mt-5 flex flex-wrap gap-3">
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
              <motion.a
                key={p.label}
                href={p.href}
                target="_blank"
                rel="noreferrer"
                {...lift}
                className="flex h-12 items-center gap-2.5 rounded-full border-2 border-line bg-white pr-5 pl-3 font-bold transition-colors hover:border-ink"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.logo} alt="" width={24} height={24} />
                {p.label}
              </motion.a>
            ))}
          </motion.div>
        </Reveal>
      </div>

      <Footer />
    </MotionConfig>
  )
}
