// import { Resend } from "resend"

// REMINDER EMAILS ARE OFF ON PURPOSE (Dec 2026).
// Reminders are still saved in the database and show up in the app's Reminders page; nothing is
// sent by email. Every email function (email.service.js, jobs/email-sweep.js) does nothing while
// `resend` is null, so this one export is the only switch.
//
// To turn emails back on:
//   1. Set RESEND_API_KEY and EMAIL_FROM (a sender on a domain verified in Resend) in server/.env.
//   2. Uncomment the import above and the client below, and delete `export const resend = null`.
//   3. Restart. The daily sweep then schedules the emails for reminders already saved.
export const resend = null
// export const resend =
//   process.env.RESEND_API_KEY && process.env.EMAIL_FROM
//     ? new Resend(process.env.RESEND_API_KEY)
//     : null

// The sender, on a domain verified in Resend, e.g. "Told You So <nudge@yourdomain.com>".
export const EMAIL_FROM = process.env.EMAIL_FROM

// Links in emails open the app.
export const APP_URL = process.env.CLIENT_URL ?? "http://localhost:3000"
