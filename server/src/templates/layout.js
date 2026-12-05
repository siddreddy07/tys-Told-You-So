/*
 * The look every email shares, in the app's sticker-book style, built the way email apps
 * need it: tables and inline styles only (no CSS file; Gmail drops web fonts and SVG, so
 * round system fonts and a hosted PNG logo). A template fills in the card; this adds the
 * receipt strip with the logo on top and one footer line below. Kept short: phones first.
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
    <a href="${url}" style="display:inline-block;padding:12px 22px;font-family:${font};font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;">${escape(text)} &rarr;</a>
  </td></tr></table>`

/**
 * One short feature line: a small pastel circle with an emoji, a bold name and a few words.
 * @param {string} icon an emoji
 */
export const feature = (icon, bg, title, line) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 10px;"><tr>
    <td width="34" valign="middle"><div style="width:28px;height:28px;line-height:28px;border-radius:999px;background:${bg};text-align:center;font-size:14px;">${icon}</div></td>
    <td valign="middle" style="font-family:${font};font-size:14px;line-height:1.4;color:${colors.inkSoft};"><b style="color:${colors.ink};">${escape(title)}</b> &middot; ${escape(line)}</td>
  </tr></table>`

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
  <tr><td align="center" style="background:${colors.butter};padding:14px 16px 0;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:480px;">
      <tr>
        <td style="padding-bottom:12px;">
          <a href="${appUrl}" style="text-decoration:none;">
            <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
              <td><img src="${LOGO_URL}" width="36" height="36" alt="" style="display:block;border:0;border-radius:10px;"></td>
              <td style="padding-left:8px;font-family:${font};font-size:18px;font-weight:800;color:${colors.ink};">Told You So</td>
            </tr></table>
          </a>
        </td>
        <td align="right" style="padding-bottom:12px;font-family:${mono};font-size:11px;letter-spacing:2px;color:${colors.inkSoft};">${escape(label)}</td>
      </tr>
      <tr><td colspan="2" style="border-top:2px dashed #e8cf86;font-size:0;line-height:0;">&nbsp;</td></tr>
    </table>
  </td></tr>

  <!-- The card -->
  <tr><td align="center" style="padding:18px 14px 6px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:480px;background:#ffffff;border:1px solid ${colors.line};border-radius:24px;box-shadow:0 10px 24px rgba(38,34,43,0.07);">
      <tr><td style="padding:22px 20px 22px;font-family:${font};color:${colors.ink};">
${card}
      </td></tr>
    </table>
  </td></tr>

  <!-- Footer -->
  <tr><td align="center" style="padding:10px 16px 24px;font-family:${font};font-size:12px;line-height:1.5;color:${colors.inkSoft};">
    ${escape(footer)} &middot; <a href="${appUrl}/settings" style="color:${colors.inkSoft};">Settings</a>
  </td></tr>

</table>
</body>
</html>`
}
