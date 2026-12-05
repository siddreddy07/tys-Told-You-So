import { upload } from "@imagekit/next"

import { api } from "@/lib/api"

const MAX_SIZE = 3 * 1024 * 1024 // 3 MB, the same limit the server checks

type UploadAuth = {
  token: string
  expire: number
  signature: string
  publicKey: string
  folder: string
}

/** What a bill needs to be saved with POST /bills. */
export type UploadedFile = {
  url: string
  fileId: string
  name: string
  size: number
  mimeType: string
}

/** Throws a friendly message when the file can't be a bill. */
export function checkBillFile(file: File) {
  if (!file.type.startsWith("image/") && file.type !== "application/pdf")
    throw new Error("Bills must be an image or a PDF")
  if (file.size > MAX_SIZE) throw new Error("Bills can be up to 3 MB")
}

/**
 * Uploads a bill photo or PDF straight to ImageKit, after the server checks its size and
 * type and signs the upload (the server checks the real file again when the bill is saved).
 * `onProgress` gets 0–100 as it goes. Needs the user to be signed in.
 */
export async function uploadFile(
  file: File,
  onProgress?: (percent: number) => void
): Promise<UploadedFile> {
  checkBillFile(file)
  const { token, expire, signature, publicKey, folder } = await api<UploadAuth>(
    "/uploads/auth",
    {
      size: file.size,
      mimeType: file.type,
    }
  )

  const result = await upload({
    token,
    expire,
    signature,
    publicKey,
    folder,
    file,
    fileName: file.name,
    onProgress: (e) => onProgress?.(Math.round((e.loaded / e.total) * 100)),
  })
  if (!result.url || !result.fileId)
    throw new Error("The upload didn’t finish. Try again.")

  return {
    url: result.url,
    fileId: result.fileId,
    name: file.name,
    size: file.size,
    mimeType: file.type,
  }
}
