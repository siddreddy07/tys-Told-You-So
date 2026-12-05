"use client"

import {
  IN,
  US,
  EU,
  GB,
  AE,
  SA,
  QA,
  KW,
  OM,
  BH,
  SG,
  MY,
  TH,
  ID,
  PH,
  BD,
  LK,
  NP,
  PK,
  JP,
  CN,
  HK,
  KR,
  AU,
  NZ,
  CA,
  CH,
  SE,
  NO,
  DK,
  ZA,
  NG,
  KE,
  EG,
  BR,
  MX,
  TR,
  RU,
} from "country-flag-icons/react/3x2"
import { ChevronDown } from "lucide-react"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { currencies } from "@/lib/currencies"
import { cn } from "@/lib/utils"

// Only the flags in the currency list, so the rest stay out of the bundle.
const Flags = {
  IN,
  US,
  EU,
  GB,
  AE,
  SA,
  QA,
  KW,
  OM,
  BH,
  SG,
  MY,
  TH,
  ID,
  PH,
  BD,
  LK,
  NP,
  PK,
  JP,
  CN,
  HK,
  KR,
  AU,
  NZ,
  CA,
  CH,
  SE,
  NO,
  DK,
  ZA,
  NG,
  KE,
  EG,
  BR,
  MX,
  TR,
  RU,
}

function Flag({ country }: { country: string }) {
  const Svg = Flags[country as keyof typeof Flags]
  return Svg ? (
    <Svg aria-hidden="true" className="h-3.5 w-5 shrink-0 rounded-[3px]" />
  ) : null
}

/** A flag + code button that opens the list of currencies. Used for prices, repair costs and Settings. */
export function CurrencySelect({
  value,
  onChange,
  className,
}: {
  value: string
  onChange: (currency: string) => void
  className?: string
}) {
  const current = currencies.find((c) => c.code === value)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Currency: ${current?.name ?? value}`}
        className={cn(
          "flex h-12 shrink-0 items-center gap-2 rounded-2xl border-2 border-line bg-white px-3 font-bold outline-none hover:bg-paper-dark focus-visible:border-ink",
          className
        )}
      >
        {current && <Flag country={current.country} />}
        {value}
        <ChevronDown className="size-4 text-ink-soft" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="max-h-72 w-60 rounded-2xl border border-line p-1.5"
      >
        <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
          {currencies.map((c) => (
            <DropdownMenuRadioItem
              key={c.code}
              value={c.code}
              className="gap-2.5 rounded-xl py-2 text-sm"
            >
              <Flag country={c.country} />
              <span className="font-bold">{c.code}</span>
              <span className="truncate text-ink-soft">{c.name}</span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
