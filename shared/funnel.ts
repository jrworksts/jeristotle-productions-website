// Ad funnel (/start): a short, one-question-per-screen application modeled on
// the Acquisition.com roadmap flow. It captures who they are, what business
// they run, when they want to act and their budget, then routes qualified
// leads straight to the booking calendar.

export const FUNNEL_TIMELINES = [
  { value: "ASAP", label: "Right away" },
  { value: "Within 30 days", label: "In the next 30 days" },
  { value: "1-3 months", label: "In 1 to 3 months" },
  { value: "Just exploring", label: "Just exploring for now" },
] as const;

export const FUNNEL_BUDGETS = [
  { value: "Under $1,500", label: "Under $1,500" },
  { value: "$1,500-$3,500", label: "$1,500 to $3,500" },
  { value: "$3,500-$7,500", label: "$3,500 to $7,500" },
  { value: "$7,500+", label: "$7,500 or more" },
] as const;

// Who goes straight to the calendar. Everyone else still gets saved and
// emailed to Jeremy, and sees a "we'll reach out" screen instead.
export const CALENDAR_TIMELINES: readonly string[] = [
  "ASAP",
  "Within 30 days",
  "1-3 months",
];
export const CALENDAR_BUDGETS: readonly string[] = [
  "$1,500-$3,500",
  "$3,500-$7,500",
  "$7,500+",
];

export type FunnelAnswers = {
  firstName: string;
  lastName: string;
  businessName: string;
  businessType: string;
  timeline: string;
  budget: string;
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
  budget: "",
  email: "",
  phone: "",
  website: "",
};

export function isQualifiedLead(answers: Pick<FunnelAnswers, "timeline" | "budget">) {
  return (
    CALENDAR_TIMELINES.includes(answers.timeline) &&
    CALENDAR_BUDGETS.includes(answers.budget)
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

// Maps the funnel answers onto the existing inquiries.submit input, so the
// lead is stored, emailed to Jeremy and handled like every other inquiry.
export function buildFunnelInquiry(answers: FunnelAnswers, source: FunnelSource = {}) {
  const fullName = `${answers.firstName.trim()} ${answers.lastName.trim()}`.trim();
  const qualified = isQualifiedLead(answers);
  const sourceParts = [source.utmSource, source.utmCampaign, source.utmContent].filter(Boolean);
  const discoverySource = (
    sourceParts.length ? `Ad funnel (${sourceParts.join(" / ")})` : "Ad funnel (/start)"
  ).slice(0, 160);

  return {
    fullName,
    businessName: answers.businessName.trim(),
    email: answers.email.trim(),
    phone: answers.phone.trim() || undefined,
    projectType: "Ad funnel application",
    promotionGoal: answers.businessType.trim().slice(0, 140) || "Not provided",
    investment: answers.budget,
    timeline: answers.timeline,
    goals: [
      `Business: ${answers.businessName.trim()} (${answers.businessType.trim()})`,
      `Wants to start: ${answers.timeline}`,
      `Budget: ${answers.budget}`,
      `Routed to: ${qualified ? "booking calendar (qualified)" : "follow-up list (not booked)"}`,
    ].join("\n"),
    discoverySource,
    website: answers.website,
  };
}
