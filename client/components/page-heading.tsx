/** Page title. `sticker` is the page's own tab sticker, stuck on at a tilt beside it. */
export function PageHeading({
  title,
  line,
  sticker,
}: {
  title: string
  line?: string
  sticker?: React.ReactNode
}) {
  return (
    <div className="flex items-center gap-3">
      {sticker && (
        <div aria-hidden="true" className="shrink-0 -rotate-6">
          {sticker}
        </div>
      )}
      <div className="min-w-0">
        <h1 className="font-display text-3xl leading-tight font-extrabold tracking-tight md:text-5xl">
          {title}
        </h1>
        {line && <p className="text-ink-soft md:text-lg">{line}</p>}
      </div>
    </div>
  )
}
