import { z } from "zod"

// The rules for a bill file, shared by the upload signature and the bills routes.
export const MAX_BILL_SIZE = 3 * 1024 * 1024 // 3 MB

export const isBillType = (type) => type.startsWith("image/") || type === "application/pdf"

export const billFileSchema = z.object({
  name: z.string({ error: "File name is required" }).trim().min(1, "File name is required").max(200),
  size: z
    .number({ error: "File size is required" })
    .int()
    .positive("File is empty")
    .max(MAX_BILL_SIZE, "Bills can be up to 3 MB"),
  mimeType: z
    .string({ error: "File type is required" })
    .refine(isBillType, "Bills must be an image or a PDF"),
})
