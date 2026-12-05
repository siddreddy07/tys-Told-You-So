"use client"

import { useState } from "react"
import { toast } from "sonner"

import { CurrencySelect } from "@/components/currency-select"
import { DatePicker } from "@/components/date-picker"
import { currencyOrGuess } from "@/lib/currencies"
import { useAuthStore } from "@/store/use-auth-store"
import { daysUntil } from "@/lib/dates"
import { useRemindersStore } from "@/store/use-reminders-store"
import { useStuffStore, type Product } from "@/store/use-stuff-store"

const inputClass =
  "h-12 w-full rounded-2xl border-2 border-line bg-white px-4 outline-none focus:border-ink"

/** Edit a product in place. Changing the warranty end also updates its reminder. */
export function EditProduct({
  product,
  onDone,
}: {
  product: Product
  onDone: () => void
}) {
  const updateProduct = useStuffStore((s) => s.updateProduct)
  const addReminder = useRemindersStore((s) => s.addReminder)

  const [name, setName] = useState(product.name)
  const [brand, setBrand] = useState(product.brand ?? "")
  const [seller, setSeller] = useState(product.seller ?? "")
  const [price, setPrice] = useState(product.price?.toString() ?? "")
  const userCurrency = useAuthStore((s) => s.user?.currency)
  const [currency, setCurrency] = useState(
    product.currency ?? currencyOrGuess(userCurrency)
  )
  const [bought, setBought] = useState(product.purchaseDate ?? "")
  const [warrantyEnds, setWarrantyEnds] = useState(product.warrantyEnds ?? "")
  const [nameMissing, setNameMissing] = useState(false)

  async function save(event: React.FormEvent) {
    event.preventDefault()
    if (!name.trim()) {
      setNameMissing(true)
      return
    }
    try {
      await updateProduct(product.id, {
        name: name.trim(),
        brand: brand.trim() || undefined,
        seller: seller.trim() || undefined,
        price: price ? Number(price) : undefined,
        currency,
        purchaseDate: bought || undefined,
        warrantyEnds: warrantyEnds || undefined,
      })
    } catch (error) {
      toast.error((error as Error).message)
      return
    }

    // Keep the "warranty ends" reminder in step with the new date.
    if (warrantyEnds !== (product.warrantyEnds ?? "")) {
      useRemindersStore.setState((s) => ({
        reminders: s.reminders.filter(
          (r) => !(r.productId === product.id && r.kind === "warranty")
        ),
      }))
      if (warrantyEnds && daysUntil(warrantyEnds) >= 0) {
        addReminder({
          id: crypto.randomUUID(),
          productId: product.id,
          title: `${name.trim()} warranty ends`,
          kind: "warranty",
          due: warrantyEnds,
          done: false,
        })
      }
    }
    onDone()
  }

  return (
    <form
      onSubmit={save}
      className="space-y-3 rounded-3xl border border-line bg-white p-4 shadow-[var(--shadow-card)]"
    >
      <div>
        <label htmlFor="edit-name" className="mb-2 block font-extrabold">
          Name
        </label>
        <input
          id="edit-name"
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            setNameMissing(false)
          }}
          aria-invalid={nameMissing}
          className={inputClass + " aria-[invalid=true]:border-[#e5484d]"}
        />
        {nameMissing && (
          <p className="mt-1.5 text-sm font-bold text-[#b42330]">
            It needs a name.
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="edit-brand" className="mb-2 block font-extrabold">
            Brand
          </label>
          <input
            id="edit-brand"
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="edit-seller" className="mb-2 block font-extrabold">
            Bought from
          </label>
          <input
            id="edit-seller"
            value={seller}
            onChange={(e) => setSeller(e.target.value)}
            placeholder="Amazon, Croma…"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="edit-price" className="mb-2 block font-extrabold">
            Price
          </label>
          <div className="flex gap-2">
            <input
              id="edit-price"
              inputMode="numeric"
              value={price}
              onChange={(e) => setPrice(e.target.value.replace(/[^0-9]/g, ""))}
              placeholder="0"
              className={inputClass}
            />
            <CurrencySelect value={currency} onChange={setCurrency} />
          </div>
        </div>
        <div>
          <p className="mb-2 font-extrabold">Bought on</p>
          <div className="flex">
            <DatePicker value={bought} onChange={setBought} label="Bought on" />
          </div>
        </div>
        <div className="sm:col-span-2">
          <p className="mb-2 font-extrabold">Warranty ends</p>
          <div className="flex gap-2">
            <DatePicker
              value={warrantyEnds}
              onChange={setWarrantyEnds}
              range="any"
              label="Warranty ends"
            />
            {warrantyEnds && (
              <button
                type="button"
                onClick={() => setWarrantyEnds("")}
                className="h-12 shrink-0 rounded-full border-2 border-line px-4 text-sm font-bold hover:bg-paper-dark"
              >
                No warranty
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="flex gap-2 pt-1">
        <button
          type="submit"
          className="h-12 flex-1 rounded-full bg-ink font-bold text-white active:scale-95"
        >
          Save changes
        </button>
        <button
          type="button"
          onClick={onDone}
          className="h-12 rounded-full border-2 border-line px-5 font-bold hover:bg-paper-dark"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}
