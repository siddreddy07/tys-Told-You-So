import Image from "next/image"

import { cn } from "@/lib/utils"

/** The Told You So cat: the app's one mascot, used wherever the keeper appears. */
export function TysMark({
  size,
  className,
  priority,
}: {
  size: number
  className?: string
  priority?: boolean
}) {
  return (
    <Image
      src="/tys-logo.png"
      alt=""
      width={size}
      height={size}
      priority={priority}
      className={cn("shrink-0", className)}
      style={{ borderRadius: size * 0.22 }}
    />
  )
}
