import { button, chip, colors, escape, formatDay, layout } from "./layout.js"

/**
 * The reminder email: a warranty ending, or one of the user's own reminders. Short on purpose.
 *
 * @param {{ name: string | null, title: string, due: string, daysLeft: number, kind: "warranty" | "service", appUrl: string }} input
 * @returns {{ subject: string, html: string, text: string }}
 */
export function reminderTemplate({ name, title, due, daysLeft, kind, appUrl }) {
  const url = `${appUrl}/reminders`
  const when = daysLeft === 0 ? "today" : `in ${daysLeft} day${daysLeft === 1 ? "" : "s"}`
  const date = formatDay(due)
  const hi = name ? `Hi ${name.split(" ")[0]}, ` : ""

  // Warranty: the thing's name is the headline. Own reminders: what they asked to be reminded of.
  const headline = kind === "warranty" ? `${title} ${when}` : title
  const line =
    kind === "warranty"
      ? daysLeft === 0
        ? "last day of free repairs. If anything's off, call them today."
        : "if anything's not quite right with it, get it checked while it's free."
      : `you asked me to nudge you about this. It's due ${when}.`
  const sentence = hi ? `${hi}${line}` : line.charAt(0).toUpperCase() + line.slice(1)
  const soon =
    daysLeft === 0
      ? chip("⏰ Today", colors.pink)
      : chip(`⏳ ${date}`, daysLeft <= 7 ? colors.butter : colors.mint)

  const subject = kind === "warranty" ? `${title} ${when}` : `Reminder: ${title}, ${when}`
  const text = [headline, date, "", sentence, "", `Open your reminders: ${url}`].join("\n")
  const html = layout({
    title: subject,
    label: "REMINDER",
    preheader: sentence,
    appUrl,
    footer: "A reminder from Told You So",
    card: `
        ${soon}
        <h1 style="margin:12px 0 8px;font-size:22px;line-height:1.25;font-weight:800;">${escape(headline)}</h1>
        <p style="margin:0 0 18px;font-size:15px;line-height:1.5;">${escape(sentence)}</p>
        ${button("Open your reminders", url)}`,
  })
  return { subject, html, text }
}
