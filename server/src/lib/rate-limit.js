import { ipKeyGenerator, rateLimit } from "express-rate-limit"

import { redis } from "../config/redis.js"

/**
 * Keeps one limit's counts in Redis, so they survive a restart and are shared by every server.
 * Each limit gets its own prefix. If Redis is missing there's no store (counted in memory), and
 * if it fails mid-request the request is let through rather than blocked (passOnStoreError).
 */
class RedisStore {
  constructor(prefix) {
    this.prefix = `rl:${prefix}:`
  }
  init(options) {
    this.windowMs = options.windowMs
  }
  async increment(key) {
    const k = this.prefix + key
    // NX: the window starts at the first hit and is not pushed back by later ones.
    const [totalHits, , ttl] = await redis.pipeline().incr(k).pexpire(k, this.windowMs, "NX").pttl(k).exec()
    return { totalHits, resetTime: new Date(Date.now() + (ttl > 0 ? ttl : this.windowMs)) }
  }
  async decrement(key) {
    await redis.decr(this.prefix + key)
  }
  async resetKey(key) {
    await redis.del(this.prefix + key)
  }
}

/**
 * All the limits in one place (express-rate-limit). The sign-in, sign-up, upload, payment and
 * other abuse-sensitive ones are counted in Redis (`shared`), the broad ones in memory, which
 * resets on a restart and counts per server: fine for floods. Over a limit: 429 with a friendly
 * message, plus Retry-After and the standard RateLimit headers.
 *  - Not signed in: counted per IP address.
 *  - Signed in (`byUser`): counted per account, so people sharing one address
 *    (an office, a phone network, the app's own proxy) never use up each other's turns.
 */
function limit({ max, minutes, byUser = false, skip, key, shared }) {
  return rateLimit({
    windowMs: minutes * 60 * 1000,
    limit: max,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    keyGenerator: key ?? (byUser ? (req) => req.user.id : (req) => ipKeyGenerator(req.ip)),
    skip,
    ...(shared && redis ? { store: new RedisStore(shared), passOnStoreError: true } : {}),
    handler: (_req, res) =>
      res.status(429).json({ error: "Too many tries. Wait a few minutes and try again." }),
  })
}

const reads = (req) => ["GET", "HEAD", "OPTIONS"].includes(req.method)

export const limits = {
  // Everything, per address: stops floods before any real work happens.
  everything: limit({ max: 300, minutes: 1 }),
  // Sign-in and sign-up: slows password guessing and fake accounts.
  signIn: limit({ max: 20, minutes: 15, shared: "signin" }),
  // Also per email address: a spoofed IP can't be used to keep guessing one account's password.
  signInEmail: limit({
    max: 10,
    minutes: 15,
    shared: "signin-email",
    key: (req) => String(req.body?.email ?? "").trim().toLowerCase() || ipKeyGenerator(req.ip),
  }),
  signUp: limit({ max: 10, minutes: 60, shared: "signup" }),
  // Anyone can post a testimonial, so only a few an hour.
  testimonial: limit({ max: 10, minutes: 60, shared: "testimonial" }),
  // Signed in (put these after requireAuth):
  writes: limit({ max: 120, minutes: 1, byUser: true, skip: reads }), // any save or delete
  uploadSignature: limit({ max: 30, minutes: 60, byUser: true, shared: "upload" }), // a signature per bill upload
  dataExportDelete: limit({ max: 5, minutes: 60, byUser: true, shared: "data" }), // download / delete all my data
  checkout: limit({ max: 10, minutes: 60, byUser: true, shared: "checkout" }), // Pro payment page
}
