const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000"

/**
 * Calls the Express server (server/). Throws the server's error message on failure.
 * GET without a body, POST with one; pass `method` for PATCH or DELETE.
 */
export async function api<T>(
  path: string,
  body?: unknown,
  method?: "PATCH" | "DELETE"
): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    // Send and receive the session cookies across ports.
    credentials: "include",
    method: method ?? (body === undefined ? "GET" : "POST"),
    headers:
      body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const data = await res.json().catch(() => null)
  if (!res.ok)
    throw new Error(data?.error ?? "Can’t reach the server. Try again.")
  return data as T
}
