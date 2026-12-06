// Runs first (imported at the top of index.js). In production, a missing setting stops the
// server at start with a clear message, instead of failing later for the first user.
// DATABASE_URL and the Neon Auth settings are checked where they are used.
if (process.env.NODE_ENV === "production") {
  const needed = {
    CLIENT_URL: "the app's address (links in payment returns and emails)",
    IMAGEKIT_PRIVATE_KEY: "uploading bills",
    IMAGEKIT_PUBLIC_KEY: "uploading bills",
    IMAGEKIT_URL_ENDPOINT: "uploading bills",
  }
  const missing = Object.entries(needed).filter(([name]) => !process.env[name])
  if (missing.length) {
    throw new Error(
      "Missing in production:\n" +
        missing.map(([name, why]) => `  ${name}: ${why}`).join("\n")
    )
  }
  if (/localhost|127\.0\.0\.1/.test(process.env.CLIENT_URL)) {
    throw new Error("CLIENT_URL points at localhost in production")
  }
}
