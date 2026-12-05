import { billFileSchema } from "../lib/bill-file.js"
import * as uploadService from "../services/upload.service.js"

// Only size and type matter here; the file name can be anything.
const uploadSchema = billFileSchema.omit({ name: true })

/** Signs one upload, only for a file that can be a bill (the real file is checked again on save). */
export function auth(req, res) {
  try {
    const body = uploadSchema.safeParse(req.body)
    if (!body.success) return res.status(400).json({ error: body.error.issues[0].message })
    res.json(uploadService.getUploadAuth())
  } catch (error) {
    console.error("[uploads.auth]", error)
    res.status(500).json({ error: "Uploads aren't available right now. Try again later." })
  }
}
