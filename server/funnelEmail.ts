// Lead email for the /start ad funnel. Kept separate from inquiryEmail.ts so the
// general consultation email (and anything that fingerprints that file) is
// untouched. Sends to jeremy@jeristotleproductions.com, Reply-To = the lead.
import { CONSULTATION_CALENDAR_URL, JERISTOTLE_EMAIL } from "../shared/const";
import type { FunnelLead } from "../shared/funnel";
import { sendJeristotleHtmlEmail } from "./inquiryEmail";

const esc = (value: string | null | undefined): string =>
  (value || "Not provided")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

const row = (label: string, value: string | null | undefined, html?: string) => `
  <tr>
    <td style="padding:11px 16px 11px 0;border-bottom:1px solid #ece7dc;color:#6b665d;font-size:13px;line-height:1.45;vertical-align:top;width:38%;">${esc(label)}</td>
    <td style="padding:11px 0;border-bottom:1px solid #ece7dc;color:#111111;font-size:15px;font-weight:700;line-height:1.5;vertical-align:top;">${html ?? esc(value)}</td>
  </tr>`;

const section = (title: string, rows: string) => `
  <tr>
    <td style="padding:0 36px 24px;">
      <p style="margin:0 0 4px;color:#8a5d00;font-size:11px;font-weight:800;letter-spacing:1.8px;text-transform:uppercase;">${esc(title)}</p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0">${rows}</table>
    </td>
  </tr>`;

function submittedAtCentral(date = new Date()): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    dateStyle: "full",
    timeStyle: "short",
  }).format(date);
}

export function buildFunnelLeadEmail(lead: FunnelLead, submittedAt = new Date()) {
  const when = submittedAtCentral(submittedAt);
  const status = lead.qualified ? "Qualified" : "Unqualified";
  const subject = `New ad lead (${status}): ${lead.businessName}, ${lead.fullName}`;
  const statusLine = lead.qualified
    ? "They were sent straight to your booking calendar."
    : "Below the calendar cutoff, so they were not sent to your calendar.";
  const badgeStyle = lead.qualified
    ? "background:#e7f4e4;color:#1e5a16;border:1px solid #b9dcb2;"
    : "background:#fbf1de;color:#7a4d00;border:1px solid #efd3a0;";
  const phoneDigits = (lead.phone || "").replace(/[^\d+]/g, "");
  const mailHref = `mailto:${esc(lead.email)}?subject=${encodeURIComponent("Your Jeristotle Productions game plan")}`;

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <meta name="color-scheme" content="light">
    <title>${esc(subject)}</title>
  </head>
  <body style="margin:0;background:#f4f1e9;color:#111111;font-family:Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f4f1e9;padding:24px 12px;">
      <tr><td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;background:#ffffff;border:1px solid #e4ddcc;">
          <tr><td style="height:8px;background:#ffb627;font-size:0;line-height:0;">&nbsp;</td></tr>
          <tr>
            <td style="padding:32px 36px 22px;">
              <p style="margin:0 0 10px;color:#8a5d00;font-size:11px;font-weight:800;letter-spacing:2.2px;text-transform:uppercase;">Jeristotle Productions · New ad lead</p>
              <h1 style="margin:0;color:#111111;font-size:30px;line-height:1.1;letter-spacing:-0.8px;">${esc(lead.businessName)}</h1>
              <p style="margin:8px 0 0;color:#5b574f;font-size:16px;">${esc(lead.fullName)}</p>
              <p style="margin:16px 0 0;"><span style="display:inline-block;${badgeStyle}font-size:12px;font-weight:800;letter-spacing:1.2px;text-transform:uppercase;padding:6px 10px;">${esc(status)}</span></p>
              <p style="margin:10px 0 0;color:#5b574f;font-size:14px;line-height:1.6;">${esc(statusLine)}</p>
            </td>
          </tr>
          ${section(
            "Contact",
            row("Name", lead.fullName) +
              row("Email", lead.email, `<a href="mailto:${esc(lead.email)}" style="color:#111111;text-decoration:none;">${esc(lead.email)}</a>`) +
              row("Phone", lead.phone, lead.phone ? `<a href="tel:${esc(phoneDigits)}" style="color:#111111;text-decoration:none;">${esc(lead.phone)}</a>` : undefined) +
              row("Texts OK", lead.smsConsent ? "Yes (ticked the text-message box)" : "No")
          )}
          ${section(
            "Business",
            row("Business name", lead.businessName) +
              row("Type of business", lead.businessType) +
              row("Annual revenue", lead.revenueLabel) +
              row("Wants to start", lead.timelineLabel)
          )}
          ${section(
            "Where they came from",
            row("Source", lead.source) + row("Submitted", `${when} (Central)`)
          )}
          <tr>
            <td style="padding:4px 36px 32px;">
              <a href="${mailHref}" style="display:inline-block;background:#111111;color:#ffffff;font-size:12px;font-weight:800;letter-spacing:1.4px;padding:14px 18px;text-decoration:none;text-transform:uppercase;">Email ${esc(lead.firstName)}</a>
              ${lead.phone ? `<a href="tel:${esc(phoneDigits)}" style="display:inline-block;margin-left:8px;border:1px solid #111111;color:#111111;font-size:12px;font-weight:800;letter-spacing:1.4px;padding:13px 18px;text-decoration:none;text-transform:uppercase;">Call</a>` : ""}
              <a href="${CONSULTATION_CALENDAR_URL}" style="display:inline-block;margin-left:8px;background:#ffb627;color:#111111;font-size:12px;font-weight:800;letter-spacing:1.4px;padding:14px 18px;text-decoration:none;text-transform:uppercase;">Calendar</a>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 36px;border-top:1px solid #ece7dc;color:#8b867c;font-size:11px;line-height:1.6;">Sent automatically by the ad funnel at jeristotleproductions.com/start. Replying to this email goes straight to ${esc(lead.email)}.</td>
          </tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;

  const text = [
    `NEW AD LEAD (${status.toUpperCase()})`,
    statusLine,
    "",
    "CONTACT",
    `Name: ${lead.fullName}`,
    `Email: ${lead.email}`,
    `Phone: ${lead.phone || "Not provided"}`,
    `Texts OK: ${lead.smsConsent ? "Yes" : "No"}`,
    "",
    "BUSINESS",
    `Business name: ${lead.businessName}`,
    `Type of business: ${lead.businessType}`,
    `Annual revenue: ${lead.revenueLabel}`,
    `Wants to start: ${lead.timelineLabel}`,
    "",
    "WHERE THEY CAME FROM",
    `Source: ${lead.source}`,
    `Submitted: ${when} (Central)`,
    "",
    `Calendar: ${CONSULTATION_CALENDAR_URL}`,
  ].join("\n");

  return { subject, html, text };
}

export async function sendFunnelLeadEmail(lead: FunnelLead) {
  const { subject, html, text } = buildFunnelLeadEmail(lead);
  return sendJeristotleHtmlEmail({
    to: JERISTOTLE_EMAIL,
    subject,
    html,
    text,
    replyTo: lead.email,
  });
}
