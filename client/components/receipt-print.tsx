const lines = [
  ["BILL", "SAVED"],
  ["WARRANTY", "KEPT"],
  ["NAG", "ON TIME"],
  ["TOTAL HASSLE", "₹0"],
]

/**
 * Faint "thermal print" on the yellow receipt strip, wide screens only
 * (phones use the strip for the page title). Behind everything, not clickable.
 */
export function ReceiptPrint() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-24 right-[max(1.5rem,calc(50%-36rem))] -z-10 hidden w-56 font-mono text-[11px] leading-[18px] font-bold text-[#cfae4c] xl:block"
    >
      {lines.map(([item, value]) => (
        <p key={item} className="flex gap-1">
          {item}
          <span className="flex-1 overflow-hidden whitespace-nowrap">
            {".".repeat(40)}
          </span>
          {value}
        </p>
      ))}
      <div className="mt-1.5 h-3 bg-[repeating-linear-gradient(90deg,currentColor_0_2px,transparent_0_4px,currentColor_0_5px,transparent_0_8px)]" />
    </div>
  )
}
