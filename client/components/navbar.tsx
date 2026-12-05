"use client"

import Link from "next/link"
import { motion, MotionConfig } from "motion/react"
import { useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import { CherrySticker, CoffeeSticker, SparklesSticker } from "stick-it-up"

import { Avatar } from "@/components/avatar"
import { BrandName } from "@/components/brand-name"
import { TysMark } from "@/components/tys-mark"
import { cn } from "@/lib/utils"
import { useAddDrawer } from "@/store/use-add-drawer"
import { useUserStore } from "@/store/use-user-store"

const links = [
  { label: "Home", href: "/", Sticker: TysMark },
  { label: "My Stuff", href: "/my-stuff", Sticker: CherrySticker },
  { label: "Documents", href: "/documents", Sticker: CoffeeSticker },
  { label: "Reminders", href: "/reminders", Sticker: SparklesSticker },
]

/**
 * Always visible. Phones: a slim top bar (logo + Add) and the four tabs fixed
 * at the bottom, in thumb reach. Desktop: one bar that stays at the top.
 */
export function Navbar() {
  const pathname = usePathname()
  const setAddOpen = useAddDrawer((s) => s.setOpen)
  const [brandHovered, setBrandHovered] = useState(false)

  // Load the saved name and settings from localStorage once, after the first render.
  useEffect(() => {
    useUserStore.persist.rehydrate()
  }, [])

  return (
    <header className="sticky top-0 z-40 shrink-0 px-4 pt-3 pb-2 md:px-6 lg:pt-4">
      <nav
        aria-label="Main"
        className="mx-auto flex max-w-6xl items-center gap-2 rounded-full border border-line bg-white p-1.5 shadow-[var(--shadow-card)] lg:p-2"
      >
        <Link
          href="/"
          aria-label="Told You So, home"
          onPointerEnter={() => setBrandHovered(true)}
          onPointerLeave={() => setBrandHovered(false)}
          className="flex items-center gap-2 rounded-full py-0.5 pr-3 pl-1"
        >
          <TysMark size={36} priority className="sticker-wiggle" />
          <span className="font-display text-lg leading-none font-extrabold tracking-tight lg:text-[1.35rem]">
            {/* Phones: always the short name, so Add and the avatar keep their room. */}
            <span aria-hidden="true" className="sm:hidden">
              TYS
            </span>
            {/* Bigger screens: "Told You So" folds into "TYS" on scroll, and back. */}
            <span className="hidden sm:inline-flex">
              <MotionConfig reducedMotion="user">
                <BrandName hovered={brandHovered} />
              </MotionConfig>
            </span>
          </span>
        </Link>

        <MotionConfig reducedMotion="user">
          <ul className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-line bg-white px-2 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] lg:static lg:flex lg:flex-1 lg:justify-center lg:gap-1 lg:border-0 lg:bg-transparent lg:p-0">
            {links.map(({ label, href, Sticker }) => {
              const active =
                href === "/" ? pathname === "/" : pathname.startsWith(href)
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative isolate flex flex-col items-center gap-0.5 rounded-2xl py-1 text-xs font-bold transition-colors duration-300 lg:h-12 lg:flex-row lg:gap-2 lg:rounded-full lg:pr-4 lg:pl-2 lg:text-[0.95rem]",
                      active
                        ? "text-ink"
                        : "text-ink-soft hover:bg-paper-dark hover:text-ink"
                    )}
                  >
                    {/* One yellow pill that glides to whichever tab is open. */}
                    {active && (
                      <motion.span
                        layoutId="nav-pill"
                        aria-hidden="true"
                        className="absolute inset-0 -z-10 rounded-2xl bg-butter-soft lg:rounded-full"
                        transition={{
                          type: "spring",
                          bounce: 0.2,
                          duration: 0.45,
                        }}
                      />
                    )}
                    <Sticker size={28} className="sticker-wiggle" />
                    {label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </MotionConfig>

        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className={cn(
            "ml-auto flex h-11 items-center gap-1.5 rounded-full bg-ink px-5 font-bold text-white transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-95 lg:h-12",
            "lg:ml-0"
          )}
        >
          <span aria-hidden="true" className="text-xl leading-none">
            +
          </span>
          Add
        </button>

        <Link
          href="/settings"
          aria-label="Settings"
          className="shrink-0 rounded-full transition-transform hover:-translate-y-0.5"
        >
          {/* Same avatar as everywhere; a dark ring marks the Settings page. */}
          <Avatar
            className={cn(
              "lg:size-12",
              pathname === "/settings" && "border-ink"
            )}
          />
        </Link>
      </nav>
    </header>
  )
}
