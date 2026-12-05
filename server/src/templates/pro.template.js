import { button, chip, colors, escape, feature, formatDay, layout, receipt } from "./layout.js"

/**
 * "You're Pro now": sent once, when a subscription first becomes active.
 *
 * @param {{ name: string | null, renewsOn: string | null, remindersPerMonth: number, appUrl: string }} input
 *   renewsOn: the next billing date (ISO), or null when Pro has no end (given free).
 * @returns {{ subject: string, html: string, text: string }}
 */
export function proTemplate({ name, renewsOn, remindersPerMonth, appUrl }) {
  const first = name ? name.split(" ")[0] : null
  const headline = first ? `You're Pro now, ${first}!` : "You're Pro now!"
  const renews = renewsOn ? formatDay(renewsOn) : "No end date"

  const features = [
    ["📄", colors.butter, "Bills read for you", "Snap or upload a bill and the details fill themselves in."],
    ["✨", colors.mint, "More reminders", `${remindersPerMonth} new ones every month, as many open as you like.`],
    ["📬", colors.pink, "Three warranty nudges", "30 days before, 7 days before, and on the day it ends."],
  ]

  const subject = "You're Pro now ✨"
  const text = [
    headline,
    "",
    "Thanks for going Pro. Here's what just unlocked:",
    ...features.map(([, , title, line]) => `- ${title}: ${line}`),
    "",
    `Plan: Pro monthly. Renews: ${renews}.`,
    "Cancel anytime in Settings. You keep Pro until the month you paid for ends.",
    "",
    `Open Told You So: ${appUrl}`,
  ].join("\n")

  const html = layout({
    title: subject,
    label: "PAID ✓",
    preheader: "Thanks for going Pro. Here's what just unlocked.",
    appUrl,
    footer: "You're getting this because you went Pro on Told You So.",
    card: `
        ${chip("Pro ✨", colors.butter)}
        <h1 style="margin:14px 0 8px;font-size:26px;line-height:1.25;font-weight:800;">${escape(headline)}</h1>
        <p style="margin:0 0 24px;font-size:16px;line-height:1.55;">Thanks for backing Told You So. Here's what just unlocked:</p>
        ${features.map(([icon, bg, title, line]) => feature(icon, bg, title, line)).join("")}
        <div style="height:8px;line-height:8px;">&nbsp;</div>
        ${receipt([
          ["Plan", "Pro monthly"],
          ["Renews", renews],
          ["Status", "Paid ✓"],
        ])}
        <p style="margin:14px 0 24px;font-size:13px;line-height:1.5;color:${colors.inkSoft};">Cancel anytime in Settings. You keep Pro until the month you paid for ends.</p>
        ${button("Open Told You So", appUrl)}`,
  })
  return { subject, html, text }
}
