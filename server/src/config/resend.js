import { Resend } from "resend"

// Resend sends the reminder emails. Null until RESEND_API_KEY and EMAIL_FROM are set in
// server/.env: then no emails are scheduled, and everything else works as usual.
export const resend =
  process.env.RESEND_API_KEY && process.env.EMAIL_FROM
    ? new Resend(process.env.RESEND_API_KEY)
    : null

// The sender, on a domain verified in Resend, e.g. "Told You So <nudge@yourdomain.com>".
export const EMAIL_FROM = process.env.EMAIL_FROM

// Links in emails open the app.
export const APP_URL = process.env.CLIENT_URL ?? "http://localhost:3000"
