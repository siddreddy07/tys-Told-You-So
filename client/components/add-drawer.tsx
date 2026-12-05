"use client"

import { Lock } from "lucide-react"
import { useRef, useState } from "react"
import { toast } from "sonner"
import { CoffeeSticker } from "stick-it-up"

import { TysMark } from "@/components/tys-mark"

import { CatSays } from "@/components/cat-says"
import { CurrencySelect } from "@/components/currency-select"
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer"
import { DatePicker } from "@/components/date-picker"
import { api } from "@/lib/api"
import { currencyOrGuess } from "@/lib/currencies"
import { addMonths, daysUntil, formatDate, todayISO } from "@/lib/dates"
import { readBill } from "@/lib/read-bill"
import { checkBillFile, uploadFile } from "@/lib/upload-file"
import { cn } from "@/lib/utils"
import { useAddDrawer } from "@/store/use-add-drawer"
import { useAuthStore } from "@/store/use-auth-store"
import { useDocumentsStore } from "@/store/use-documents-store"
import { useRemindersStore } from "@/store/use-reminders-store"
import { useStuffStore, type Category } from "@/store/use-stuff-store"

const categories: Category[] = [
  "Electronics",
  "Kitchen",
  "Home",
  "Vehicles",
  "Other",
]

const warranties: { label: string; months: number | null }[] = [
  { label: "Not sure", months: null },
  { label: "6 months", months: 6 },
  { label: "1 year", months: 12 },
  { label: "2 years", months: 24 },
  { label: "3 years", months: 36 },
  { label: "5 years", months: 60 },
]

type Step = "choose" | "details" | "saved"

function Chip({
  selected,
  onClick,
  children,
}: {
  selected: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "h-10 shrink-0 rounded-full border-2 px-4 text-sm font-bold whitespace-nowrap transition-[transform,background-color] active:scale-95",
        selected
          ? "border-ink bg-ink text-white"
          : "border-line bg-white hover:bg-paper-dark"
      )}
    >
      {children}
    </button>
  )
}

/** One row of chips that scrolls sideways instead of wrapping, to keep the drawer short. */
function ChipRow({ children }: { children: React.ReactNode }) {
  return (
    <div className="-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 pb-1 md:-mx-6 md:px-6">
      {children}
    </div>
  )
}

const primaryButton =
  "flex h-12 w-full items-center justify-center gap-1.5 rounded-full bg-ink px-6 text-base font-bold text-white transition-transform hover:-translate-y-0.5 active:scale-95"

/** "Add a thing" opens over whatever page you're on, from any + Add button. */
/** Pro unlocks "Upload the bill" (AI fills the form in). Off until plans exist on the server. */
const IS_PRO = false

export function AddDrawer() {
  const { open, setOpen } = useAddDrawer()
  const addProduct = useStuffStore((s) => s.addProduct)
  const addDocument = useDocumentsStore((s) => s.addDocument)
  const addReminder = useRemindersStore((s) => s.addReminder)

  const fileInput = useRef<HTMLInputElement>(null)
  const [step, setStep] = useState<Step>("choose")
  const [showPro, setShowPro] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [name, setName] = useState("")
  const [months, setMonths] = useState<number | null>(null)
  const [bought, setBought] = useState(todayISO())
  const [category, setCategory] = useState<Category | undefined>()
  const [price, setPrice] = useState("")
  // Starts on the user's saved currency (else their location's); can be changed for this one thing.
  const userCurrency = currencyOrGuess(useAuthStore((s) => s.user?.currency))
  const [currency, setCurrency] = useState<string>()
  const [showMore, setShowMore] = useState(false)
  const [nameMissing, setNameMissing] = useState(false)
  // null when idle; while saving, the bill's upload progress (0–100) once it starts.
  const [saving, setSaving] = useState<{ progress?: number } | null>(null)
  const [saved, setSaved] = useState<{
    name: string
    warrantyEnds?: string
  } | null>(null)

  const warrantyEnds = bought && months ? addMonths(bought, months) : undefined

  function reset() {
    setStep("choose")
    setShowPro(false)
    setFile(null)
    setName("")
    setMonths(null)
    setBought(todayISO())
    setCategory(undefined)
    setPrice("")
    setCurrency(undefined)
    setShowMore(false)
    setNameMissing(false)
    setSaving(null)
    setSaved(null)
  }

  async function onBillPicked(picked: File | undefined) {
    if (!picked) return
    try {
      checkBillFile(picked)
    } catch (error) {
      toast.error((error as Error).message)
      return
    }
    setFile(picked)
    // Fill in whatever the bill reading finds; leave the rest empty.
    const found = await readBill(picked)
    if (found.name) setName(found.name)
    if (found.purchaseDate) setBought(found.purchaseDate)
    if (found.warrantyMonths) setMonths(found.warrantyMonths)
    setStep("details")
  }

  /**
   * Uploads the bill to ImageKit and saves it, linked to the thing.
   * Returns false if either step failed; the thing itself is already saved by then.
   */
  async function saveBill(bill: File, productId: string) {
    try {
      const uploaded = await uploadFile(bill, (progress) =>
        setSaving({ progress })
      )
      const { bill: savedBill } = await api<{
        bill: { id: string; url: string }
      }>("/bills", { ...uploaded, warrantyCardId: productId })
      // Shown in Documents right away, without reloading the bills.
      addDocument({
        id: savedBill.id,
        name: bill.name,
        type: "Invoice",
        productId,
        productName: name.trim(),
        addedOn: todayISO(),
        url: savedBill.url,
      })
      return true
    } catch {
      return false
    }
  }

  async function save(event: React.FormEvent) {
    event.preventDefault()
    if (saving) return
    const trimmed = name.trim()
    if (!trimmed) {
      setNameMissing(true)
      return
    }
    // Things are saved to your account, so sign in first.
    if (useAuthStore.getState().status !== "signed-in") {
      useAuthStore.getState().setDialogOpen(true)
      return
    }

    // 1. The thing itself. If this fails, nothing else happens.
    setSaving({})
    let id: string
    try {
      const created = await addProduct({
        name: trimmed,
        category,
        price: price ? Number(price) : undefined,
        currency: currency ?? userCurrency,
        purchaseDate: bought || undefined,
        warrantyEnds,
      })
      id = created.id
    } catch (error) {
      toast.error((error as Error).message)
      setSaving(null)
      return
    }

    // 2. The bill. If it fails the thing stays saved; the bill can be added later.
    if (file && !(await saveBill(file, id))) {
      toast.warning(
        "Saved! But the bill didn’t upload. You can add it later from the item."
      )
    }
    if (warrantyEnds && daysUntil(warrantyEnds) >= 0) {
      addReminder({
        id: crypto.randomUUID(),
        productId: id,
        title: `${trimmed} warranty ends`,
        kind: "warranty",
        due: warrantyEnds,
        done: false,
      })
    }
    setSaving(null)
    setSaved({ name: trimmed, warrantyEnds })
    setStep("saved")
  }

  return (
    <Drawer
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) reset()
      }}
      showSwipeHandle
    >
      <DrawerContent className="bg-background md:inset-x-[max(1rem,calc(50%-18rem))]!">
        <div className="overflow-y-auto px-4 pt-2 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-base md:px-6">
          <input
            ref={fileInput}
            type="file"
            accept="image/*,application/pdf"
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(e) => onBillPicked(e.target.files?.[0])}
          />

          {step === "choose" && (
            <>
              <div className="flex items-center gap-3">
                <TysMark size={40} />
                <DrawerTitle className="font-display text-2xl font-extrabold">
                  Add a thing
                </DrawerTitle>
              </div>

              <button
                type="button"
                onClick={() =>
                  IS_PRO ? fileInput.current?.click() : setShowPro(true)
                }
                className="relative mt-4 flex w-full items-center gap-4 rounded-3xl border-2 border-ink bg-butter-soft p-5 text-left shadow-[4px_4px_0_var(--ink)] transition-transform hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-none"
              >
                {!IS_PRO && (
                  <span className="absolute top-3 right-3 flex items-center gap-1 rounded-full bg-ink px-2.5 py-1 text-xs font-bold text-white">
                    <Lock className="size-3" strokeWidth={3} />
                    Pro
                  </span>
                )}
                {/* Coffee cup = Documents, where the bill gets saved */}
                <CoffeeSticker size={48} className="shrink-0" />
                <span>
                  <span className="block text-lg font-extrabold">
                    Upload the bill
                  </span>
                  <span className="block text-sm text-ink-soft">
                    Photo, screenshot or PDF. We fill in the details.
                  </span>
                </span>
              </button>

              {showPro && (
                <p
                  role="status"
                  className="mt-3 rounded-2xl bg-pink-soft px-4 py-3 text-sm"
                >
                  <span className="font-extrabold">This one’s for Pro.</span>{" "}
                  Snap the bill and AI fills in everything. Pro is coming soon;
                  for now, type it in.
                </p>
              )}

              <button
                type="button"
                onClick={() => setStep("details")}
                className="mt-3 w-full rounded-3xl border-2 border-line bg-white p-5 text-left transition-colors hover:bg-paper-dark"
              >
                <span className="block text-lg font-extrabold">Type it in</span>
                <span className="block text-sm text-ink-soft">
                  Just the name is enough to start.
                </span>
              </button>
            </>
          )}

          {step === "details" && (
            <form onSubmit={save}>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStep("choose")}
                  aria-label="Back"
                  className="grid size-11 place-items-center rounded-full text-2xl font-bold hover:bg-paper-dark"
                >
                  ‹
                </button>
                <DrawerTitle className="font-display text-2xl font-extrabold">
                  Add a thing
                </DrawerTitle>
              </div>

              {file && (
                <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl bg-mint-soft px-4 py-2">
                  <p className="truncate text-sm font-bold">
                    Bill attached: {file.name}
                  </p>
                  <button
                    type="button"
                    onClick={() => setFile(null)}
                    className="h-9 shrink-0 text-sm font-bold underline underline-offset-4"
                  >
                    Remove
                  </button>
                </div>
              )}

              {/* Name and warranty in one card: the two things every item needs */}
              <div
                className={cn(
                  "mt-4 rounded-2xl border-2 bg-white focus-within:border-ink",
                  nameMissing ? "border-[#e5484d]" : "border-line"
                )}
              >
                <label htmlFor="add-name" className="sr-only">
                  What is it?
                </label>
                <input
                  id="add-name"
                  autoFocus
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value)
                    setNameMissing(false)
                  }}
                  placeholder="What is it? Samsung TV, iPhone 15…"
                  aria-invalid={nameMissing}
                  aria-describedby={nameMissing ? "add-name-hint" : undefined}
                  className="h-12 w-full rounded-t-2xl bg-transparent px-4 font-bold outline-none placeholder:font-normal"
                />
                <div className="flex items-center gap-2 border-t border-line py-2 pl-4">
                  <p className="shrink-0 text-sm font-extrabold">Warranty</p>
                  <div className="flex [scrollbar-width:none] gap-1.5 overflow-x-auto pr-4">
                    {warranties.map((w) => (
                      <button
                        key={w.label}
                        type="button"
                        onClick={() => setMonths(w.months)}
                        aria-pressed={months === w.months}
                        className={cn(
                          "h-8 shrink-0 rounded-full px-3 text-sm font-bold whitespace-nowrap active:scale-95",
                          months === w.months
                            ? "bg-ink text-white"
                            : "bg-paper-dark hover:bg-line"
                        )}
                      >
                        {w.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              {nameMissing && (
                <p
                  id="add-name-hint"
                  className="mt-1.5 text-sm font-bold text-[#b42330]"
                >
                  Give it a name so you can find it later.
                </p>
              )}
              {warrantyEnds && (
                <p className="mt-2 text-sm">
                  <span className="font-bold text-[#1f6b3f]">
                    {daysUntil(warrantyEnds) >= 0
                      ? `Covered until ${formatDate(warrantyEnds)}`
                      : `Ended on ${formatDate(warrantyEnds)}`}
                  </span>
                  {bought === todayISO() && (
                    <>
                      <span className="text-ink-soft">
                        , counting from today.{" "}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowMore(true)}
                        className="font-bold underline underline-offset-4"
                      >
                        Change date
                      </button>
                    </>
                  )}
                </p>
              )}

              {showMore ? (
                <div className="mt-5 space-y-5 border-t border-line pt-5">
                  <div>
                    <p className="mb-2 font-extrabold">Bought on</p>
                    <div className="flex items-center gap-2">
                      <DatePicker
                        value={bought}
                        onChange={setBought}
                        label="Bought on"
                      />
                      <Chip
                        selected={!bought}
                        onClick={() => {
                          setBought(bought ? "" : todayISO())
                        }}
                      >
                        Don’t remember
                      </Chip>
                    </div>
                  </div>

                  <div>
                    <p className="mb-2 font-extrabold">Kind of thing</p>
                    <ChipRow>
                      {categories.map((c) => (
                        <Chip
                          key={c}
                          selected={category === c}
                          onClick={() =>
                            setCategory(category === c ? undefined : c)
                          }
                        >
                          {c}
                        </Chip>
                      ))}
                    </ChipRow>
                  </div>

                  <div>
                    <label
                      htmlFor="add-price"
                      className="mb-2 block font-extrabold"
                    >
                      Price
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="add-price"
                        inputMode="numeric"
                        value={price}
                        onChange={(e) =>
                          setPrice(e.target.value.replace(/[^0-9]/g, ""))
                        }
                        placeholder="What did you pay?"
                        className="h-12 w-full min-w-0 rounded-2xl border-2 border-line bg-white px-4 font-bold outline-none placeholder:font-normal focus:border-ink"
                      />
                      <CurrencySelect
                        value={currency ?? userCurrency}
                        onChange={setCurrency}
                      />
                    </div>
                  </div>

                  {!file && (
                    <button
                      type="button"
                      onClick={() => fileInput.current?.click()}
                      className="flex w-full items-center gap-3 rounded-2xl border-2 border-dashed border-line px-4 py-3 text-left font-bold hover:bg-paper-dark"
                    >
                      <CoffeeSticker size={32} className="shrink-0" />
                      Attach the bill
                    </button>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowMore(true)}
                  className="mt-4 h-11 font-bold text-ink-soft underline underline-offset-4 hover:text-ink"
                >
                  More details (optional)
                </button>
              )}

              <button
                type="submit"
                disabled={Boolean(saving)}
                className={cn(
                  primaryButton,
                  "relative mt-5 overflow-hidden disabled:translate-y-0 disabled:opacity-90"
                )}
              >
                {/* The bill's upload fills the button from left to right. */}
                {saving?.progress !== undefined && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-0 left-0 bg-white/20 transition-[width]"
                    style={{ width: `${saving.progress}%` }}
                  />
                )}
                <span className="relative">
                  {!saving
                    ? "Save it"
                    : saving.progress === undefined
                      ? "Saving…"
                      : `Uploading the bill… ${saving.progress}%`}
                </span>
              </button>
            </form>
          )}

          {step === "saved" && saved && (
            <>
              <CatSays>
                <DrawerTitle className="font-display text-3xl leading-none font-extrabold">
                  Saved!
                </DrawerTitle>
                <p className="mt-1.5 text-ink-soft">
                  I’ll look after your {saved.name}.
                  {saved.warrantyEnds && daysUntil(saved.warrantyEnds) >= 0
                    ? ` I’ll remind you before the warranty ends on ${formatDate(saved.warrantyEnds)}.`
                    : ""}
                </p>
              </CatSays>
              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <button type="button" onClick={reset} className={primaryButton}>
                  <span aria-hidden="true" className="text-xl leading-none">
                    +
                  </span>
                  Add another
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false)
                    reset()
                  }}
                  className="flex h-12 w-full items-center justify-center rounded-full border-2 border-line bg-white px-6 font-bold transition-[transform,background-color] hover:-translate-y-0.5 hover:bg-paper-dark active:scale-95"
                >
                  I’m done
                </button>
              </div>
            </>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  )
}
