/** A white list with dividers: the one container used for every list in the app. */
export function ListCard({ children }: { children: React.ReactNode }) {
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-3xl border border-line bg-white shadow-[var(--shadow-card)]">
      {children}
    </ul>
  )
}
