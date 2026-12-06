// Only real mailbox providers can sign up: Gmail, Apple and Proton. No made-up
// or throwaway addresses (example.com and the like).
// ALLOWED_EMAIL_DOMAINS (comma separated) replaces the list; used only to test with fake users.
const DEFAULT_DOMAINS = [
  "gmail.com",
  "googlemail.com",
  "icloud.com",
  "me.com",
  "mac.com",
  "proton.me",
  "protonmail.com",
  "protonmail.ch",
  "pm.me",
]

const allowed = process.env.ALLOWED_EMAIL_DOMAINS
  ? process.env.ALLOWED_EMAIL_DOMAINS.split(",").map((d) => d.trim().toLowerCase())
  : DEFAULT_DOMAINS

export const EMAIL_DOMAIN_MESSAGE = "Use a Gmail, iCloud or Proton email address."

export function isAllowedEmail(email) {
  return allowed.includes(email.split("@").pop().toLowerCase())
}
