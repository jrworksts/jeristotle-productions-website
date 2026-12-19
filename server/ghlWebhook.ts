// Sends every funnel lead to GoHighLevel through an inbound webhook.
// /start leads use GHL_FUNNEL_WEBHOOK_URL. /system leads use
// GHL_SYSTEM_WEBHOOK_URL (their own demo follow-up workflow), falling back to
// GHL_FUNNEL_WEBHOOK_URL if that is not set. URLs live in Render environment
// variables (not in this public repo). If none is set, this quietly does nothing.
//
// GHL can take 10-25 seconds to answer, so this runs in the background (the
// visitor never waits on it) with a 30-second timeout. A timeout is NOT
// retried: GHL usually still receives the lead, and a second send would start
// the follow-up workflow twice. Only a connection failure (nothing reached
// GHL) is retried, once, after 5 seconds.
import { ghlLeadPayload, type FunnelLead } from "../shared/funnel";

const TIMEOUT_MS = 30_000;
const RETRY_DELAY_MS = 5_000;

export type GhlResult = { sent: boolean; status?: number; timedOut?: boolean; attempts: number };

async function postOnce(url: string, body: string) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

const isAbort = (error: unknown) =>
  error instanceof Error && (error.name === "AbortError" || error.name === "TimeoutError");

export async function sendLeadToGhl(
  lead: FunnelLead,
  wait: (ms: number) => Promise<void> = ms => new Promise(resolve => setTimeout(resolve, ms))
): Promise<GhlResult> {
  const url =
    (lead.page === "system" || lead.page === "home"
      ? process.env.GHL_SYSTEM_WEBHOOK_URL
      : undefined) ||
    process.env.GHL_FUNNEL_WEBHOOK_URL;
  if (!url) return { sent: false, attempts: 0 };
  const body = JSON.stringify(ghlLeadPayload(lead));

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const response = await postOnce(url, body);
      if (!response.ok) console.warn(`[Funnel] GHL webhook returned ${response.status}`);
      return { sent: response.ok, status: response.status, attempts: attempt };
    } catch (error) {
      if (isAbort(error)) return { sent: false, timedOut: true, attempts: attempt };
      if (attempt === 2) throw error;
      console.warn(`[Funnel] GHL webhook connection failed; retrying in ${RETRY_DELAY_MS / 1000}s.`, String(error).slice(0, 200));
      await wait(RETRY_DELAY_MS);
    }
  }
  return { sent: false, attempts: 2 };
}
