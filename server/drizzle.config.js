import { defineConfig } from "drizzle-kit"

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.js",
  out: "./drizzle",
  casing: "snake_case",
  // Only our tables. neon_auth belongs to Neon Auth.
  schemaFilter: ["public"],
  dbCredentials: { url: process.env.DATABASE_URL },
})
