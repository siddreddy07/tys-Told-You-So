import { button, colors, escape, feature, formatDay, layout } from "./layout.js"

/**
 * "You're Pro now": sent once, when a subscription first becomes active. Short on purpose.
 *
 * @param {{ name: string | null, renewsOn: string | null, remindersPerMonth: number, appUrl: string }} input
 *   renewsOn: the next billing date (ISO), or null when Pro has no end (given free).
 * @returns {{ subject: string, html: string, text: string }}
 */
export function proTemplate({ name, renewsOn, remindersPerMonth, appUrl }) {
  const first = name ? name.split(" ")[0] : null
  const headline = first ? `You're Pro now, ${first}!` : "You're Pro now!"
  const renews = renewsOn
    ? `Renews on ${formatDay(renewsOn)}. Cancel anytime in Settings.`
    : "Yours, with no end date."

  const features = [
    ["📄", colors.butter, "Bills read for you", "snap one, it fills in"],
    ["✨", colors.mint, "More reminders", `${remindersPerMonth} new a month`],
    ["📬", colors.pink, "Warranty nudges", "30d, 7d and on the day"],
  ]

  const subject = "You're Pro now ✨"
  const text = [
    headline,
    renews,
    "",
    ...features.map(([, , title, line]) => `- ${title}: ${line}`),
    "",
    `Open Told You So: ${appUrl}`,
  ].join("\n")

  const html = layout({
    title: subject,
    label: "PAID ✓",
    preheader: renews,
    appUrl,
    footer: "You went Pro on Told You So",
    card: `
        <h1 style="margin:0 0 6px;font-size:22px;line-height:1.25;font-weight:800;">${escape(headline)} ✨</h1>
        <p style="margin:0 0 18px;font-size:14px;line-height:1.5;color:${colors.inkSoft};">${escape(renews)}</p>
        ${features.map(([icon, bg, title, line]) => feature(icon, bg, title, line)).join("")}
        <div style="height:10px;line-height:10px;">&nbsp;</div>
        ${button("Open Told You So", appUrl)}`,
  })
  return { subject, html, text }
}
