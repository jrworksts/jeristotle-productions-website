// Ad funnel (/start): a short, one-question-per-screen application modeled on
// the Acquisition.com roadmap flow. It captures who they are, what business
// they run, when they want to act and their annual revenue, then routes qualified
// leads straight to the booking calendar.

export const FUNNEL_TIMELINES = [
  { value: "ASAP", label: "Right away" },
  { value: "Within 30 days", label: "In the next 30 days" },
  { value: "1-3 months", label: "In 1 to 3 months" },
  { value: "Just exploring", label: "Just exploring for now" },
] as const;

export const FUNNEL_REVENUES = [
  { value: "Under $100K", label: "Under $100K" },
  { value: "$100K-$250K", label: "$100K to $250K" },
  { value: "$250K-$500K", label: "$250K to $500K" },
  { value: "$500K-$1M", label: "$500K to $1M" },
  { value: "$1M+", label: "$1M or more" },
] as const;

// Who goes straight to the calendar. Everyone else still gets saved and
// emailed to Jeremy, and sees a "we'll reach out" screen instead.
export const CALENDAR_TIMELINES: readonly string[] = [
  "ASAP",
  "Within 30 days",
  "1-3 months",
];
// Annual revenue cutoff for the calendar: $100K+ (set Nov 30, 2026).
// To tighten to $250K+, remove "$100K-$250K" from this list.
export const CALENDAR_REVENUES: readonly string[] = [
  "$100K-$250K",
  "$250K-$500K",
  "$500K-$1M",
  "$1M+",
];

export type FunnelAnswers = {
  firstName: string;
  lastName: string;
  businessName: string;
  businessType: string;
  timeline: string;
  revenue: string;
  email: string;
  phone: string;
  website: string; // honeypot, must stay empty
};

export const emptyFunnelAnswers: FunnelAnswers = {
  firstName: "",
  lastName: "",
  businessName: "",
  businessType: "",
  timeline: "",
  revenue: "",
  email: "",
  phone: "",
  website: "",
};

export function isQualifiedLead(answers: Pick<FunnelAnswers, "timeline" | "revenue">) {
  return (
    CALENDAR_TIMELINES.includes(answers.timeline) &&
    CALENDAR_REVENUES.includes(answers.revenue)
  );
}

export type FunnelSource = {
  utmSource?: string;
  utmCampaign?: string;
  utmContent?: string;
};

export function readFunnelSource(search: string): FunnelSource {
  const params = new URLSearchParams(search);
  const pick = (key: string) => params.get(key)?.trim().slice(0, 50) || undefined;
  return {
    utmSource: pick("utm_source"),
    utmCampaign: pick("utm_campaign"),
    utmContent: pick("utm_content"),
  };
}

const labelFor = (
  options: readonly { value: string; label: string }[],
  value: string
) => options.find(option => option.value === value)?.label || value;

// Maps the funnel answers onto the existing inquiries.submit input, so the
// lead is stored and emailed to jeremy@jeristotleproductions.com like every
// other inquiry. That email's row labels are fixed (they live in a file the
// outreach system fingerprints), so each value here is self-describing and
// the full application is repeated as a clean block in "goals".
export function buildFunnelInquiry(answers: FunnelAnswers, source: FunnelSource = {}) {
  const fullName = `${answers.firstName.trim()} ${answers.lastName.trim()}`.trim();
  const businessName = answers.businessName.trim();
  const businessType = answers.businessType.trim();
  const email = answers.email.trim();
  const phone = answers.phone.trim();
  const qualified = isQualifiedLead(answers);
  const timelineLabel = labelFor(FUNNEL_TIMELINES, answers.timeline);
  const revenueLabel = labelFor(FUNNEL_REVENUES, answers.revenue);
  const sourceParts = [source.utmSource, source.utmCampaign, source.utmContent].filter(Boolean);
  const discoverySource = (
    sourceParts.length ? `Ad funnel (${sourceParts.join(" / ")})` : "Ad funnel (/start)"
  ).slice(0, 160);
  const result = qualified
    ? "QUALIFIED: sent to the booking calendar"
    : "BELOW CUTOFF: not booked, follow up personally";

  return {
    fullName,
    businessName,
    email,
    phone: phone || undefined,
    projectType: qualified
      ? "Ad funnel lead (qualified, sent to calendar)"
      : "Ad funnel lead (not booked, follow up)",
    promotionGoal: `Type of business: ${businessType}`.slice(0, 140),
    investment: `Annual revenue: ${revenueLabel}`.slice(0, 100),
    timeline: `Wants to start: ${timelineLabel}`.slice(0, 100),
    goals: [
      "AD FUNNEL APPLICATION (jeristotleproductions.com/start)",
      "",
      `Result: ${result}`,
      "",
      `Name: ${fullName}`,
      `Business: ${businessName}`,
      `Type of business: ${businessType}`,
      `Annual revenue: ${revenueLabel}`,
      `Wants to start: ${timelineLabel}`,
      `Email: ${email}`,
      `Phone: ${phone || "Not provided"}`,
      `Source: ${discoverySource}`,
    ].join("\n"),
    discoverySource,
    website: answers.website,
  };
}
