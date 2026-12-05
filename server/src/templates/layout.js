/*
 * The look every email shares, in the app's sticker-book style, built the way email apps
 * need it: tables and inline styles only (no CSS file; Gmail drops web fonts and SVG, so
 * round system fonts and a hosted PNG logo). A template fills in the card; this adds the
 * receipt strip with the logo on top and the footer below.
 */

export const colors = {
  ink: "#26222b",
  inkSoft: "#6b6470",
  line: "#efe4d4",
  paper: "#f7eddf",
  cream: "#fff8ef",
  butter: "#fff0bf",
  mint: "#d4f5df",
  pink: "#ffdbe6",
}
export const font = "'Trebuchet MS', 'Segoe UI', Arial, sans-serif"
export const mono = "'Courier New', Courier, monospace"

// The app icon (the cat holding a receipt), on ImageKit so email apps can load it.
// Uploaded once from client/public/tys-logo.png to the /brand folder; 96px wide for sharp 48px.
const LOGO_URL = `${process.env.IMAGEKIT_URL_ENDPOINT ?? "https://ik.imagekit.io/0pc9z3elm"}/brand/tys-logo.png?tr=w-96`

/** Makes text safe to put inside HTML. */
export function escape(s) {
  return String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
}

/** "Sun, 13 Dec 2026" from "2026-12-13" (or a full ISO time). */
export function formatDay(iso) {
  return new Date(iso.length === 10 ? `${iso}T00:00:00Z` : iso).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  })
}

/** A small round label, e.g. "Today" or "Pro ✨". */
export const chip = (text, bg) =>
  `<span style="display:inline-block;background:${bg};border-radius:999px;padding:6px 13px;font-size:13px;font-weight:700;color:${colors.ink};">${escape(text)}</span>`

/** The dark pill button. */
export const button = (text, url) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td style="background:${colors.ink};border-radius:999px;">
    <a href="${url}" style="display:inline-block;padding:14px 26px;font-family:${font};font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;">${escape(text)} &rarr;</a>
  </td></tr></table>`

/**
 * A little printed receipt: label on the left, value on the right, dashed edges.
 * @param {Array<[string, string]>} rows
 */
export const receipt = (rows) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${colors.cream};border-top:2px dashed ${colors.line};border-bottom:2px dashed ${colors.line};">
    ${rows
      .map(
        ([label, value]) =>
          `<tr><td style="padding:8px 14px;font-family:${mono};font-size:12px;color:${colors.inkSoft};text-transform:uppercase;letter-spacing:1px;">${escape(label)}</td>
               <td align="right" style="padding:8px 14px;font-family:${mono};font-size:13px;font-weight:700;color:${colors.ink};text-transform:uppercase;">${escape(value)}</td></tr>`
      )
      .join("")}
  </table>`

/**
 * One row with a pastel circle icon, a bold line and a soft line under it.
 * @param {string} icon an emoji
 */
export const feature = (icon, bg, title, line) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 14px;"><tr>
    <td width="44" valign="top"><div style="width:40px;height:40px;line-height:40px;border-radius:999px;background:${bg};text-align:center;font-size:19px;">${icon}</div></td>
    <td valign="top" style="padding-left:12px;font-family:${font};">
      <div style="font-size:15px;font-weight:700;color:${colors.ink};">${escape(title)}</div>
      <div style="font-size:14px;line-height:1.45;color:${colors.inkSoft};">${escape(line)}</div>
    </td></tr></table>`

/**
 * The whole email around a card.
 * @param {{ title: string, label: string, preheader: string, card: string, footer: string, appUrl: string }} parts
 *   label: small word top right (e.g. "REMINDER"); preheader: the grey preview line in the inbox;
 *   card: the card's inner HTML; footer: one plain line under it (why they got this).
 */
export function layout({ title, label, preheader, card, footer, appUrl }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light">
<title>${escape(title)}</title>
</head>
<body style="margin:0;padding:0;background:${colors.cream};-webkit-text-size-adjust:100%;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escape(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${colors.cream};">

  <!-- Receipt strip with the logo -->
  <tr><td align="center" style="background:${colors.butter};padding:20px 16px 0;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:480px;">
      <tr>
        <td style="padding-bottom:16px;">
          <a href="${appUrl}" style="text-decoration:none;">
            <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
              <td><img src="${LOGO_URL}" width="48" height="48" alt="" style="display:block;border:0;border-radius:12px;"></td>
              <td style="padding-left:10px;font-family:${font};font-size:21px;font-weight:800;color:${colors.ink};">Told You So</td>
            </tr></table>
          </a>
        </td>
        <td align="right" style="padding-bottom:16px;font-family:${mono};font-size:11px;letter-spacing:2px;color:${colors.inkSoft};">${escape(label)}</td>
      </tr>
      <tr><td colspan="2" style="border-top:2px dashed #e8cf86;font-size:0;line-height:0;">&nbsp;</td></tr>
    </table>
  </td></tr>

  <!-- The card -->
  <tr><td align="center" style="padding:26px 16px 8px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:480px;background:#ffffff;border:1px solid ${colors.line};border-radius:28px;box-shadow:0 14px 30px rgba(38,34,43,0.08);">
      <tr><td style="padding:30px 26px 28px;font-family:${font};color:${colors.ink};">
${card}
      </td></tr>
    </table>
  </td></tr>

  <!-- Footer -->
  <tr><td align="center" style="padding:16px 16px 36px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:480px;">
      <tr><td align="center" style="font-family:${mono};font-size:11px;line-height:1.7;letter-spacing:1px;color:${colors.inkSoft};">
        BILL ........ SAVED<br>NAG ......... ON TIME<br>TOTAL HASSLE ...... &#8377;0
      </td></tr>
      <tr><td align="center" style="padding-top:14px;font-family:${font};font-size:12px;line-height:1.5;color:${colors.inkSoft};">
        ${escape(footer)}<br>
        <a href="${appUrl}/settings" style="color:${colors.inkSoft};">Settings</a>
      </td></tr>
    </table>
  </td></tr>

</table>
</body>
</html>`
}
