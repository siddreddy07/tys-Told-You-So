import { redis } from "../config/redis.js"

/*
 * A small cache in front of the database. Redis is only ever a shortcut: if it's missing or
 * fails, the answer just comes from `load()`, and the request never fails because of it.
 */

export const MINUTE = 60
export const DAY = 24 * 60 * 60

/** Each person's cached lists, one Redis hash per kind (a field per search/page inside it). */
export const keys = {
  stuff: (userId) => `stuff:${userId}`,
  docs: (userId) => `docs:${userId}`,
  reminders: (userId) => `reminders:${userId}`,
  me: (userId) => `me:${userId}`, // profile + plan, for GET /auth/me
}

/**
 * The cached answer for `key` (and `field`, when the key is a hash of variants), or `load()`
 * when there isn't one, which is then kept for `ttl` seconds.
 */
export async function cached(key, ttl, load, field) {
  if (redis) {
    try {
      const hit = field === undefined ? await redis.get(key) : await redis.hget(key, field)
      if (hit !== null && hit !== undefined) return hit
    } catch (error) {
      console.error("[cache] read failed:", error.message)
    }
  }
  const value = await load()
  if (redis) {
    try {
      if (field === undefined) await redis.set(key, value, { ex: ttl })
      else await redis.pipeline().hset(key, { [field]: value }).expire(key, ttl).exec()
    } catch (error) {
      console.error("[cache] write failed:", error.message)
    }
  }
  return value
}

/** Throws away what's cached under these keys, so the next read is fresh. */
export async function forget(...toForget) {
  if (!redis) return
  try {
    await redis.del(...toForget)
  } catch (error) {
    console.error("[cache] delete failed:", error.message)
  }
}

/** A person's things changed: their things, documents and reminders all hang off them. */
export const forgetStuff = (userId) =>
  forget(keys.stuff(userId), keys.docs(userId), keys.reminders(userId))
/** A bill changed. */
export const forgetDocs = (userId) => forget(keys.docs(userId))
/** Their profile or plan changed (currency, a payment, a cancel). */
export const forgetMe = (userId) => forget(keys.me(userId))
/** A reminder changed. */
export const forgetReminders = (userId) => forget(keys.reminders(userId))
