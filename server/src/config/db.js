import { neon } from "@neondatabase/serverless"
import { drizzle } from "drizzle-orm/neon-http"

import * as schema from "../db/schema.js"

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is missing. Add it to server/.env")
}

export const sql = neon(process.env.DATABASE_URL)
// camelCase in JS, snake_case columns in Postgres.
export const db = drizzle({ client: sql, schema, casing: "snake_case" })
