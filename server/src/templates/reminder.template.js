import { button, chip, colors, escape, formatDay, layout, receipt } from "./layout.js"

/**
 * The reminder email: a warranty ending, or one of the user's own reminders.
 *
 * @param {{ name: string | null, title: string, due: string, daysLeft: number, kind: "warranty" | "service", appUrl: string }} input
 * @returns {{ subject: string, html: string, text: string }}
 */
export function reminderTemplate({ name, title, due, daysLeft, kind, appUrl }) {
  const url = `${appUrl}/reminders`
  const when = daysLeft === 0 ? "today" : `in ${daysLeft} day${daysLeft === 1 ? "" : "s"}`
  const date = formatDay(due)
  const hi = name ? `Hi ${name.split(" ")[0]},` : "Hi there,"

  // Warranty: the thing's name is the headline. Own reminders: what they asked to be reminded of.
  const headline = kind === "warranty" ? `${title} ${when}` : title
  const line =
    kind === "warranty"
      ? daysLeft === 0
        ? "Last day of free repairs. If anything's off with it, call them today."
        : "If anything's not quite right with it, get it checked now, while it's still free."
      : `You asked me to nudge you about this. It's due ${when}.`
  const soon =
    daysLeft === 0
      ? chip("⏰ Today", colors.pink)
      : chip(`⏳ In ${daysLeft} day${daysLeft === 1 ? "" : "s"}`, daysLeft <= 7 ? colors.butter : colors.mint)

  const subject = kind === "warranty" ? `${title} ${when}` : `Reminder: ${title}, ${when}`
  const text = [hi, "", headline, date, "", line, "", `Open your reminders: ${url}`, "", "Told You So"].join("\n")
  const html = layout({
    title: subject,
    label: "REMINDER",
    preheader: line,
    appUrl,
    footer: "You're getting this because of a reminder in Told You So.",
    card: `
        <p style="margin:0 0 16px;font-size:15px;color:${colors.inkSoft};">${escape(hi)}</p>
        ${soon}
        <h1 style="margin:14px 0 10px;font-size:25px;line-height:1.25;font-weight:800;">${escape(headline)}</h1>
        <p style="margin:0 0 20px;font-size:16px;line-height:1.55;">${escape(line)}</p>
        ${receipt([
          [kind === "warranty" ? "Warranty ends" : "Due", date],
          ["Time left", when],
        ])}
        <div style="height:24px;line-height:24px;">&nbsp;</div>
        ${button("Open your reminders", url)}`,
  })
  return { subject, html, text }
}
