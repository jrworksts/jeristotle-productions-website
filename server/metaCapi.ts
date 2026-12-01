import { createHash } from "node:crypto";
import type { FunnelLead } from "../shared/funnel";

// Meta Conversions API: server-side copies of the browser Pixel events.
// The token lives only in the Render env var META_CAPI_TOKEN.
// Set META_TEST_EVENT_CODE while testing in Events Manager > Test events;
// remove it afterward so events count normally.

const GRAPH_VERSION = "v23.0";
const DEFAULT_PIXEL_ID = "1162359793429001";

export type MetaRequestContext = {
  eventId?: string;
  eventSourceUrl?: string;
  clientIp?: string;
  userAgent?: string;
  fbp?: string;
  fbc?: string;
};

const sha256 = (value: string) =>
  createHash("sha256").update(value, "utf8").digest("hex");

const hashed = (value: string | undefined) =>
  value && value.trim() ? [sha256(value.trim().toLowerCase())] : undefined;

// Meta wants digits only, with country code. Assume US for 10-digit numbers.
export function normalizePhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `1${digits}`;
  return digits;
}

export function buildMetaLeadEvents(
  lead: FunnelLead,
  ctx: MetaRequestContext,
  now = new Date()
) {
  const firstName = lead.firstName;
  const lastName = lead.fullName.startsWith(firstName)
    ? lead.fullName.slice(firstName.length).trim()
    : "";
  const user_data = {
    em: hashed(lead.email),
    ph: lead.phone ? [sha256(normalizePhone(lead.phone))] : undefined,
    fn: hashed(firstName),
    ln: hashed(lastName),
    external_id: hashed(lead.email),
    client_ip_address: ctx.clientIp,
    client_user_agent: ctx.userAgent,
    fbp: ctx.fbp,
    fbc: ctx.fbc,
  };
  const custom_data = {
    content_name: "Ad funnel /start",
    lead_status: lead.qualified ? "qualified" : "unqualified",
  };
  const eventId = ctx.eventId || `${now.getTime()}-${sha256(lead.email).slice(0, 12)}`;
  const base = {
    event_time: Math.floor(now.getTime() / 1000),
    action_source: "website",
    event_source_url: ctx.eventSourceUrl,
    user_data,
    custom_data,
  };
  const events: Record<string, unknown>[] = [
    { ...base, event_name: "Lead", event_id: eventId },
  ];
  if (lead.qualified) {
    events.push({ ...base, event_name: "QualifiedLead", event_id: `${eventId}-q` });
  }
  return events;
}

export async function sendMetaLeadEvents(lead: FunnelLead, ctx: MetaRequestContext) {
  const token = process.env.META_CAPI_TOKEN;
  if (!token) return { sent: false as const, reason: "no token" };
  const pixelId = process.env.META_PIXEL_ID || DEFAULT_PIXEL_ID;

  const body: Record<string, unknown> = { data: buildMetaLeadEvents(lead, ctx) };
  if (process.env.META_TEST_EVENT_CODE) {
    body.test_event_code = process.env.META_TEST_EVENT_CODE;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  try {
    const response = await fetch(
      `https://graph.facebook.com/${GRAPH_VERSION}/${pixelId}/events?access_token=${encodeURIComponent(token)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: controller.signal,
      }
    );
    const text = await response.text();
    if (!response.ok) {
      console.warn(`[Meta CAPI] ${response.status}: ${text.slice(0, 400)}`);
      return { sent: false as const, reason: `status ${response.status}` };
    }
    return { sent: true as const, response: text.slice(0, 200) };
  } finally {
    clearTimeout(timer);
  }
}
