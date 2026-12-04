/**
 * Reads product details from a bill photo or PDF.
 *
 * Placeholder: returns nothing until the backend's AI extraction is connected
 * (see BACKEND.md, section 5.1). Fields it can't find stay empty; never guess.
 */
export async function readBill(_file: File): Promise<{
  name?: string
  purchaseDate?: string
  warrantyMonths?: number
}> {
  return {}
}
