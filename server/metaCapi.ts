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
    content_name: `Ad funnel /${lead.page}`,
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

// ---------------------------------------------------------------------------
// CRM events from the GHL "Ad Leads" pipeline (via /api/ghl/pipeline-event).
// They tell Meta which leads went on to book, show up and buy, so delivery can
// favor people like them. external_id matches the Lead event (hashed email).

export type PipelineContact = {
  email: string;
  phone: string;
  firstName: string;
  lastName: string;
  dealKey: string; // opportunity id or contact id; only used hashed, for dedupe
};

export function pipelineEventName(stage: string, status: string) {
  const s = stage.toLowerCase();
  if (status.toLowerCase() === "won" || s === "won") return "Purchase";
  if (s.includes("call booked")) return "Schedule";
  if (s.includes("call held")) return "CallHeld";
  if (s.includes("proposal")) return "ProposalSent";
  return null;
}

export function buildMetaPipelineEvent(
  eventName: string,
  contact: PipelineContact,
  value: number,
  now = new Date()
) {
  const dealId = sha256(contact.dealKey || contact.email || contact.phone).slice(0, 16);
  const event: Record<string, unknown> = {
    event_name: eventName,
    // Same deal + same event = same id, so repeat webhooks are deduplicated.
    event_id: `${eventName}-${dealId}`,
    event_time: Math.floor(now.getTime() / 1000),
    action_source: "system_generated",
    user_data: {
      em: hashed(contact.email),
      ph: contact.phone ? [sha256(normalizePhone(contact.phone))] : undefined,
      fn: hashed(contact.firstName),
      ln: hashed(contact.lastName),
      external_id: hashed(contact.email),
    },
    custom_data: {
      content_name: "Ad Leads pipeline",
      ...(eventName === "Purchase" ? { value: value > 0 ? value : 0, currency: "USD" } : {}),
    },
  };
  return event;
}

export async function sendMetaPipelineEvent(
  eventName: string,
  contact: PipelineContact,
  value: number
) {
  const token = process.env.META_CAPI_TOKEN;
  if (!token) return { sent: false as const, reason: "no token" };
  if (!contact.email && !contact.phone) return { sent: false as const, reason: "no email or phone" };
  const pixelId = process.env.META_PIXEL_ID || DEFAULT_PIXEL_ID;

  const body: Record<string, unknown> = {
    data: [buildMetaPipelineEvent(eventName, contact, value)],
  };
  if (process.env.META_TEST_EVENT_CODE) body.test_event_code = process.env.META_TEST_EVENT_CODE;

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
      console.warn(`[Meta CAPI] pipeline ${eventName} ${response.status}: ${text.slice(0, 400)}`);
      return { sent: false as const, reason: `status ${response.status}` };
    }
    return { sent: true as const };
  } finally {
    clearTimeout(timer);
  }
}
