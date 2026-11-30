// Sends every /start funnel lead to GoHighLevel through an inbound webhook.
// The URL lives in the GHL_FUNNEL_WEBHOOK_URL environment variable on Render
// (not in this public repo). If it is not set, this quietly does nothing.
import { ghlLeadPayload, type FunnelLead } from "../shared/funnel";

export async function sendLeadToGhl(lead: FunnelLead): Promise<{ sent: boolean; status?: number }> {
  const url = process.env.GHL_FUNNEL_WEBHOOK_URL;
  if (!url) return { sent: false };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(ghlLeadPayload(lead)),
      signal: controller.signal,
    });
    if (!response.ok) {
      console.warn(`[Funnel] GHL webhook returned ${response.status}`);
    }
    return { sent: response.ok, status: response.status };
  } finally {
    clearTimeout(timer);
  }
}
