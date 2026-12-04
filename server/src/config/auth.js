import { AsyncLocalStorage } from "node:async_hooks"

import { createAuthServer } from "@neon/auth/server"

// Holds the current Express req/res so Neon's SDK can read and set cookies per request.
export const requestStore = new AsyncLocalStorage()

const authConfig = {
  baseUrl: process.env.NEON_AUTH_BASE_URL,
  cookieSecret: process.env.NEON_AUTH_COOKIE_SECRET,
}

if (!authConfig.baseUrl || !authConfig.cookieSecret) {
  throw new Error("NEON_AUTH_BASE_URL and NEON_AUTH_COOKIE_SECRET must be set in server/.env")
}

// Neon Managed Better Auth (users and sessions live in the neon_auth schema).
export const auth = createAuthServer({
  ...authConfig,
  context: () => {
    const { req, res } = requestStore.getStore()
    return {
      getCookies: () => req.headers.cookie ?? "",
      // The SDK gives maxAge in seconds; Express wants milliseconds.
      setCookie: (name, value, { maxAge, ...options }) =>
        res.cookie(name, value, {
          ...options,
          ...(maxAge !== undefined && { maxAge: maxAge * 1000 }),
        }),
      getHeader: (name) => req.get(name) ?? null,
      getOrigin: () => req.get("origin") ?? `${req.protocol}://${req.get("host")}`,
      getFramework: () => "express",
    }
  },
})

/** Express middleware: makes req/res available to `auth` for the rest of the request. */
export function withAuthContext(req, res, next) {
  requestStore.run({ req, res }, next)
}
