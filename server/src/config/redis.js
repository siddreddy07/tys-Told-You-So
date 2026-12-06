import { Redis } from "@upstash/redis"

// Upstash Redis over HTTP: a cache for the home page numbers and each person's lists.
// Optional: without these two settings (or if Redis is down) everything is read from the
// database as before, just slower.
const { UPSTASH_REDIS_REST_URL: url, UPSTASH_REDIS_REST_TOKEN: token } = process.env

export const redis = url && token ? new Redis({ url, token }) : null

if (!redis) {
  console.warn("[cache] UPSTASH_REDIS_REST_URL / _TOKEN not set: no caching, the database answers every time")
}
