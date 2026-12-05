import ImageKit from "@imagekit/nodejs"

// ImageKit stores the bill files. Null until IMAGEKIT_PRIVATE_KEY is set in server/.env.
export const imagekit = process.env.IMAGEKIT_PRIVATE_KEY
  ? new ImageKit({ privateKey: process.env.IMAGEKIT_PRIVATE_KEY })
  : null

// Safe to send to the browser: it needs these to upload straight to ImageKit.
export const imagekitPublic = {
  publicKey: process.env.IMAGEKIT_PUBLIC_KEY,
  urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT,
}

// Where every bill file goes in the ImageKit media library.
export const BILLS_FOLDER = "/bills"
