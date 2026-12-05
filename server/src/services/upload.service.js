import { BILLS_FOLDER, imagekit, imagekitPublic } from "../config/imagekit.js"
import { isBillType, MAX_BILL_SIZE } from "../lib/bill-file.js"

function notConfigured() {
  return new Error("IMAGEKIT_PRIVATE_KEY isn't set in server/.env")
}

/** A one-time signature (valid 30 minutes) so the browser can upload one file straight to ImageKit. */
export function getUploadAuth() {
  if (!imagekit) throw notConfigured()
  return {
    ...imagekit.helper.getAuthenticationParameters(),
    ...imagekitPublic,
    folder: BILLS_FOLDER,
  }
}

function badFile(message) {
  return Object.assign(new Error(message), { status: 400, expected: true })
}

/**
 * Asks ImageKit what was really uploaded, since the browser's word can't be trusted.
 * Returns the real url, size and type; a file that breaks the bill rules is deleted and refused.
 */
export async function verifyBillFile(fileId) {
  if (!imagekit) throw notConfigured()
  const file = await imagekit.files.get(fileId).catch(() => null)
  if (!file?.url) throw badFile("That upload wasn't found. Upload the bill again.")

  const mimeType = file.mime ?? ""
  if (!isBillType(mimeType) || !file.size || file.size > MAX_BILL_SIZE) {
    await deleteFile(fileId)
    throw badFile("Bills must be an image or a PDF, up to 3 MB")
  }
  return { url: file.url, size: file.size, mimeType }
}

/** Removes a file from ImageKit. A failure is logged, never thrown: the bill is already gone. */
export async function deleteFile(fileId) {
  if (!imagekit) return
  try {
    await imagekit.files.delete(fileId)
  } catch (error) {
    console.error("[uploads.deleteFile]", fileId, error.message)
  }
}
