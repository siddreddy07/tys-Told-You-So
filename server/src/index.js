import cors from "cors"
import express from "express"

import { withAuthContext } from "./config/auth.js"
import { sql } from "./config/db.js"
import { startEmailSweep } from "./jobs/email-sweep.js"
import { authRoutes } from "./routes/auth.routes.js"
import { billRoutes } from "./routes/bill.routes.js"
import { billingRoutes, billingWebhook } from "./routes/billing.routes.js"
import { dataRoutes } from "./routes/data.routes.js"
import { devRoutes } from "./routes/dev.routes.js"
import { reminderRoutes } from "./routes/reminder.routes.js"
import { repairRoutes } from "./routes/repair.routes.js"
import { testimonialRoutes } from "./routes/testimonial.routes.js"
import { uploadRoutes } from "./routes/upload.routes.js"
import { warrantyCardRoutes } from "./routes/warranty-card.routes.js"

const app = express()
// The Next.js app. credentials: true lets the browser send and receive the session cookies.
app.use(cors({ origin: process.env.CLIENT_URL ?? "http://localhost:3000", credentials: true }))
// Dodo's webhook needs the body exactly as sent to check its signature, so it comes before express.json().
app.post("/billing/webhook", express.raw({ type: "application/json" }), billingWebhook)
app.use(express.json())
app.use(withAuthContext)

app.use("/auth", authRoutes)
app.use("/warranty-cards", warrantyCardRoutes)
app.use("/bills", billRoutes)
app.use("/billing", billingRoutes)
app.use("/data", dataRoutes)
app.use("/reminders", reminderRoutes)
app.use("/repairs", repairRoutes)
app.use("/testimonials", testimonialRoutes)
app.use("/uploads", uploadRoutes)
// Email previews, e.g. http://localhost:4000/dev/emails/pro. Never on the live server.
if (process.env.NODE_ENV !== "production") app.use("/dev", devRoutes)

// Health check: is the server up, and can it reach the database?
app.get("/health", async (_req, res) => {
  try {
    const [row] = await sql`select now() as time`
    res.json({ ok: true, db: "connected", time: row.time })
  } catch (error) {
    res.status(503).json({ ok: false, db: "unreachable", error: error.message })
  }
})

const port = process.env.PORT || 4000
// Last: anything no route handled. A broken JSON body gets a plain 400, never Express's HTML page with a stack trace.
app.use((error, _req, res, _next) => {
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ error: "The request body isn't valid JSON" })
  }
  console.error("[server]", error)
  res.status(500).json({ error: "Something went wrong. Try again." })
})

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`)
  startEmailSweep()
})
