/**
 * The reminder email. A plain stand-in: the real HTML design replaces the body of this
 * function later; keep its input and output ({ subject, html, text }) the same.
 *
 * @param {{ name: string | null, title: string, due: string, daysLeft: number, kind: "warranty" | "service", url: string }} input
 */
export function reminderEmail({ name, title, due, daysLeft, kind, url }) {
  const when = daysLeft === 0 ? "today" : `in ${daysLeft} day${daysLeft === 1 ? "" : "s"}`
  const date = new Date(`${due}T00:00:00Z`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  })
  const hi = name ? `Hi ${name},` : "Hi,"
  const line =
    kind === "warranty"
      ? `${title} ${when} (${date}). If anything's not right with it, now's the time to get it checked for free.`
      : `A nudge for "${title}", due ${when} (${date}).`

  const subject = kind === "warranty" ? `${title} ${when}` : `Reminder: ${title}`
  const text = `${hi}\n\n${line}\n\nOpen your reminders: ${url}\n\nTold You So`
  const html = `<p>${escape(hi)}</p><p>${escape(line)}</p><p><a href="${url}">Open your reminders</a></p><p>Told You So</p>`
  return { subject, html, text }
}

function escape(s) {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
}
