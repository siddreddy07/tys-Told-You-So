import { ipKeyGenerator, rateLimit } from "express-rate-limit"

/**
 * All the limits in one place (express-rate-limit, counted in memory, so they reset on a
 * restart and count per server: fine for one server). Over a limit: 429 with a friendly
 * message, plus Retry-After and the standard RateLimit headers.
 *  - Not signed in: counted per IP address.
 *  - Signed in (`byUser`): counted per account, so people sharing one address
 *    (an office, a phone network, the app's own proxy) never use up each other's turns.
 */
function limit({ max, minutes, byUser = false, skip, key }) {
  return rateLimit({
    windowMs: minutes * 60 * 1000,
    limit: max,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    keyGenerator: key ?? (byUser ? (req) => req.user.id : (req) => ipKeyGenerator(req.ip)),
    skip,
    handler: (_req, res) =>
      res.status(429).json({ error: "Too many tries. Wait a few minutes and try again." }),
  })
}

const reads = (req) => ["GET", "HEAD", "OPTIONS"].includes(req.method)

export const limits = {
  // Everything, per address: stops floods before any real work happens.
  everything: limit({ max: 300, minutes: 1 }),
  // Sign-in and sign-up: slows password guessing and fake accounts.
  signIn: limit({ max: 20, minutes: 15 }),
  // Also per email address: a spoofed IP can't be used to keep guessing one account's password.
  signInEmail: limit({
    max: 10,
    minutes: 15,
    key: (req) => String(req.body?.email ?? "").trim().toLowerCase() || ipKeyGenerator(req.ip),
  }),
  signUp: limit({ max: 10, minutes: 60 }),
  // Anyone can post a testimonial, so only a few an hour.
  testimonial: limit({ max: 10, minutes: 60 }),
  // Signed in (put these after requireAuth):
  writes: limit({ max: 120, minutes: 1, byUser: true, skip: reads }), // any save or delete
  uploadSignature: limit({ max: 30, minutes: 60, byUser: true }), // a signature per bill upload
  dataExportDelete: limit({ max: 5, minutes: 60, byUser: true }), // download / delete all my data
  checkout: limit({ max: 10, minutes: 60, byUser: true }), // Pro payment page
}
