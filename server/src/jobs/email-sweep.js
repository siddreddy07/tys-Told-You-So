import { resend } from "../config/resend.js"
import { sweepReminderEmails } from "../services/email.service.js"

const DAY = 24 * 60 * 60 * 1000

/**
 * Once when the server starts, then once a day: schedule every reminder email that has
 * come within Resend's 30 days. Safe to run any number of times; nothing is sent twice.
 */
export function startEmailSweep() {
  if (!resend) {
    console.log("[email] reminder emails are off (see src/config/resend.js); reminders show in the app only")
    return
  }
  const run = () =>
    sweepReminderEmails()
      .then((n) => console.log(`[email] sweep: ${n} new email${n === 1 ? "" : "s"} scheduled`))
      .catch((error) => console.error("[email] sweep failed", error.message))
  run()
  setInterval(run, DAY)
}
