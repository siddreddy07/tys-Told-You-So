import { cn } from "@/lib/utils"
import type { WarrantyStatus } from "@/lib/dates"

const styles: Record<WarrantyStatus, { label: string; className: string }> = {
  active: { label: "Covered", className: "bg-mint-soft text-[#1f6b3f]" },
  soon: { label: "Ending soon", className: "bg-butter-soft text-[#7a5600]" },
  expired: { label: "Expired", className: "bg-pink-soft text-[#9b2c4b]" },
  unknown: {
    label: "No warranty info",
    className: "bg-paper-dark text-ink-soft",
  },
}

export function StatusBadge({ status }: { status: WarrantyStatus }) {
  const { label, className } = styles[status]
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2.5 py-0.5 text-sm font-bold",
        className
      )}
    >
      {label}
    </span>
  )
}
