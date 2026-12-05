// Optional: copy each guide signup into GoHighLevel through an inbound
// webhook (a separate workflow from the /start ad funnel). The URL lives only
// in the Render env var GHL_GUIDES_WEBHOOK_URL; if unset this does nothing.
import { findGuide } from "../shared/guides";
import type { GuideSubscriber } from "./guidesStore";

export async function sendGuideLeadToGhl(
  sub: GuideSubscriber,
  slug: string,
  source: string,
  campaign: string,
  content: string
): Promise<{ sent: boolean; status?: number }> {
  const url = process.env.GHL_GUIDES_WEBHOOK_URL;
  if (!url) return { sent: false };
  const guide = findGuide(slug);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        first_name: sub.firstName,
        email: sub.email,
        guide: guide?.title || slug,
        guide_slug: slug,
        utm_source: source,
        utm_campaign: campaign,
        utm_content: content,
        tags: ["guide download", `guide-${slug}`, `source-${source}`, "nurture list"],
        submitted_at: new Date().toISOString(),
      }),
      signal: controller.signal,
    });
    return { sent: response.ok, status: response.status };
  } finally {
    clearTimeout(timer);
  }
}
