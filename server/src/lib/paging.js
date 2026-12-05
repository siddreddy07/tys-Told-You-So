import { z } from "zod"

// ?limit=&offset= on list routes: 10 newest by default, at most 50 at a time.
export const pagingSchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(10),
  offset: z.coerce.number().int().min(0).default(0),
})
