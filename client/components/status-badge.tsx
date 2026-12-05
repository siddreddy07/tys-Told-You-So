import { cn } from "@/lib/utils"
import type { WarrantyStatus } from "@/lib/dates"

const styles: Record<WarrantyStatus, { label: string; className: string }> = {
  active: { label: "Covered", className: "bg-mint-soft text-[#1f6b3f]" },
  soon: { label: "Ending soon", className: "bg-butter-soft text-[#7a5600]" },
  expired: { label: "Expired", className: "bg-pink-soft text-[#9b2c4b]" },
  unknown: {
    label: "No info", // short, so it stays on one line next to the name
    className: "bg-paper-dark text-ink-soft",
  },
}

/** The warranty status as a coloured pill. `label` replaces the words, keeping the colour. */
export function StatusBadge({
  status,
  label: customLabel,
}: {
  status: WarrantyStatus
  label?: string
}) {
  const { label: defaultLabel, className } = styles[status]
  const label = customLabel ?? defaultLabel
  return (
    <span
      className={cn(
        "inline-flex shrink-0 rounded-full px-2.5 py-0.5 text-sm font-bold whitespace-nowrap",
        className
      )}
    >
      {label}
    </span>
  )
}
