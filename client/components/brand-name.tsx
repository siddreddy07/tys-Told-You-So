"use client"

import { motion } from "motion/react"
import { useEffect, useState } from "react"

// "Told You So" as capitals and the letters after them. Folding the tails away leaves "TYS".
const parts = [
  { cap: "T", tail: "old " },
  { cap: "Y", tail: "ou " },
  { cap: "S", tail: "o" },
]

/**
 * The navbar name on bigger screens: "Told You So" at the top of the page, folding into
 * "TYS" once the page scrolls, and back. Hovering the logo (`hovered`) unfolds it again.
 */
export function BrandName({ hovered }: { hovered: boolean }) {
  const [scrolled, setScrolled] = useState(false)

  // The page scrolls inside <main id="page-scroll">, not the window.
  // Two thresholds, so it doesn't flicker when resting right at the edge.
  useEffect(() => {
    const page = document.getElementById("page-scroll")
    if (!page) return
    const onScroll = () =>
      setScrolled((was) => (was ? page.scrollTop > 16 : page.scrollTop > 48))
    page.addEventListener("scroll", onScroll, { passive: true })
    return () => page.removeEventListener("scroll", onScroll)
  }, [])

  const short = scrolled && !hovered

  return (
    <span aria-hidden="true" className="inline-flex whitespace-pre">
      {parts.map(({ cap, tail }, i) => (
        <span key={cap} className="inline-flex">
          <motion.span
            className="inline-block"
            animate={{ scale: short ? 1.06 : 1 }}
            transition={{ type: "spring", bounce: 0.4, duration: 0.5 }}
          >
            {cap}
          </motion.span>
          <motion.span
            className="inline-block overflow-hidden"
            initial={false}
            animate={
              short
                ? { width: 0, opacity: 0, filter: "blur(4px)", y: -2 }
                : { width: "auto", opacity: 1, filter: "blur(0px)", y: 0 }
            }
            transition={{
              // Width and lift keep the springy feel.
              type: "spring",
              bounce: 0.15,
              duration: 0.55,
              // Folding goes from the end ("o", "ou", "old"); unfolding from the start.
              delay: (short ? parts.length - 1 - i : i) * 0.07,
              // Blur and fade ease instead: a spring overshoots, and blur below 0 is invalid CSS.
              filter: {
                type: "tween",
                ease: "easeOut",
                duration: 0.35,
                delay: (short ? parts.length - 1 - i : i) * 0.07,
              },
              opacity: {
                type: "tween",
                ease: "easeOut",
                duration: 0.35,
                delay: (short ? parts.length - 1 - i : i) * 0.07,
              },
            }}
          >
            {tail}
          </motion.span>
        </span>
      ))}
    </span>
  )
}
