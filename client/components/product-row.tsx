import Link from "next/link"

import { formatDate, warrantyStatus } from "@/lib/dates"
import type { Product } from "@/store/use-stuff-store"
import { StatusBadge } from "./status-badge"

function warrantyLine(product: Product) {
  if (!product.warrantyEnds) return "no warranty info"
  const date = formatDate(product.warrantyEnds)
  return warrantyStatus(product.warrantyEnds) === "expired"
    ? `warranty ended ${date}`
    : `warranty until ${date}`
}

/** Two lines: name and status, then brand and warranty date. Opens the product. */
export function ProductRow({ product }: { product: Product }) {
  return (
    <li>
      <Link
        href={`/my-stuff/${product.id}`}
        className="block px-4 py-3 transition-colors hover:bg-paper-dark/60 md:px-5"
      >
        <div className="flex items-center justify-between gap-3">
          <p className="flex min-w-0 items-center gap-2 font-extrabold">
            {product.imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={product.imageUrl}
                alt=""
                className="size-7 shrink-0 rounded-lg bg-paper-dark object-cover"
              />
            )}
            <span className="truncate">{product.name}</span>
          </p>
          <StatusBadge status={warrantyStatus(product.warrantyEnds)} />
        </div>
        <p className="mt-0.5 truncate text-sm text-ink-soft">
          {[product.brand ?? product.category, warrantyLine(product)]
            .filter(Boolean)
            .join(", ")}
        </p>
      </Link>
    </li>
  )
}
