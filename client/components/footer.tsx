import Link from "next/link"

const links = [
  { label: "About TYS", href: "/about" },
  { label: "About us", href: "/about#us" },
]

/** The bottom of the receipt: torn edge, the TYS mark set huge, three links. */
export function Footer() {
  return (
    // Cancels <main>'s bottom padding so the footer runs to the very bottom.
    <footer className="mt-16 -mb-28 lg:-mb-16">
      <div className="tear-up" />
      <div className="overflow-hidden bg-ink text-white">
        <div className="mx-auto box-content max-w-6xl px-4 pt-10 md:px-6 md:pt-14">
          <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="font-display text-3xl font-extrabold md:text-4xl">
                Told You So
              </p>
              <p className="mt-1 max-w-[30ch] text-white/60">
                Your bills, kept. Your warranties, nagged on time.
              </p>
            </div>
            <nav aria-label="Footer">
              <ul className="flex flex-wrap gap-x-6 gap-y-2 font-bold">
                {links.map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      className="underline decoration-white/30 decoration-2 underline-offset-4 transition-colors hover:decoration-butter-soft"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
                <li>
                  <a
                    href="https://buymeacoffee.com/siddharthreddy"
                    target="_blank"
                    rel="noreferrer"
                    className="underline decoration-white/30 decoration-2 underline-offset-4 transition-colors hover:decoration-butter-soft"
                  >
                    Buy me a coffee
                  </a>
                </li>
              </ul>
            </nav>
          </div>

          <p className="mt-8 border-t border-white/15 pt-4 text-sm text-white/50">
            © {new Date().getFullYear()} Told You So. Made for people who lose
            receipts.
          </p>
          {/* The mark, set as big as the page allows and cropped by the bottom edge */}
          <p
            aria-hidden="true"
            className="-mb-[0.16em] pt-4 pb-24 font-display text-[44vw] leading-[0.8] font-black tracking-tighter text-butter-soft select-none md:text-[26rem] lg:pb-0"
          >
            TYS
          </p>
        </div>
      </div>
    </footer>
  )
}
