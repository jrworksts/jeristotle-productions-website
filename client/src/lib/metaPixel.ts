// Meta Pixel helpers. The base Pixel code lives in client/index.html.
// Every browser event that also goes to the Conversions API carries the
// same event ID, so Meta counts it once (deduplication).

export const META_PIXEL_ID = "1162359793429001";

type Fbq = (...args: unknown[]) => void;
type PixelWindow = Window & { fbq?: Fbq };

function fbq(...args: unknown[]) {
  (window as PixelWindow).fbq?.(...args);
}

export function newMetaEventId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export function trackPageView() {
  fbq("track", "PageView");
}

export function trackStandard(
  event: string,
  params: Record<string, unknown>,
  eventId: string
) {
  fbq("track", event, params, { eventID: eventId });
}

export function trackCustom(
  event: string,
  params: Record<string, unknown>,
  eventId: string
) {
  fbq("trackCustom", event, params, { eventID: eventId });
}

function readCookie(name: string) {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : undefined;
}

// Browser IDs Meta uses to match server events to ad clicks.
export function readMetaBrowserIds() {
  const fbp = readCookie("_fbp");
  let fbc = readCookie("_fbc");
  if (!fbc) {
    const fbclid = new URLSearchParams(window.location.search).get("fbclid");
    if (fbclid) fbc = `fb.1.${Date.now()}.${fbclid}`;
  }
  return { fbp, fbc };
}
