import { z } from "zod"

// A 3-letter ISO currency code like INR or USD; lowercase is accepted and stored uppercase.
export const currencySchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{3}$/, "Currency must be a 3-letter code like INR")

// Used when neither the request nor the user's profile has one.
export const DEFAULT_CURRENCY = "INR"
