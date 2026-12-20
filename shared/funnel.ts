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
  smsConsent: string; // legacy field; consent is now given by submitting the form
  website: string; // honeypot, must stay empty
};

// No text-message disclosure is shown on /start (Jeremy's decision, Dec 3):
// every lead who submits with a phone number is treated as OK to text. This
// records what actually happened, so don't change it to imply more.
export const SMS_CONSENT_TEXT =
  "Submitted the /start inquiry form with this phone number. No separate text-message disclosure was shown.";

export const emptyFunnelAnswers: FunnelAnswers = {
  firstName: "",
  lastName: "",
  businessName: "",
  businessType: "",
  timeline: "",
  revenue: "",
  email: "",
  phone: "",
  smsConsent: "",
  website: "",
};

export function isQualifiedLead(answers: Pick<FunnelAnswers, "timeline" | "revenue">) {
  return (
    CALENDAR_TIMELINES.includes(answers.timeline) &&
    CALENDAR_REVENUES.includes(answers.revenue)
  );
}

// Which page the lead came from. /system and homepage leads go to the system
// GHL workflow (GHL_SYSTEM_WEBHOOK_URL, if set) with demo-focused follow-up.
// "home" = the form at the bottom of the homepage (jeristotleproductions.com).
export const FUNNEL_PAGES = ["start", "system", "home"] as const;
export type FunnelPage = (typeof FUNNEL_PAGES)[number];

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

// What the browser sends to funnel.submit.
export type FunnelSubmission = Omit<FunnelAnswers, "website"> &
  FunnelSource & { website?: string; page?: FunnelPage };

export function toFunnelSubmission(
  answers: FunnelAnswers,
  source: FunnelSource = {},
  page: FunnelPage = "start"
): FunnelSubmission {
  return { ...answers, ...source, page };
}

// Normalized lead, built on the server, used for the email and the record.
export type FunnelLead = {
  firstName: string;
  fullName: string;
  businessName: string;
  businessType: string;
  email: string;
  phone: string;
  timeline: string;
  timelineLabel: string;
  revenue: string;
  revenueLabel: string;
  source: string;
  utmSource?: string;
  utmCampaign?: string;
  utmContent?: string;
  qualified: boolean;
  smsConsent: boolean;
  page: FunnelPage;
};

export function buildFunnelLead(input: FunnelSubmission): FunnelLead {
  const firstName = input.firstName.trim();
  const page: FunnelPage =
    input.page === "system" || input.page === "home" ? input.page : "start";
  const sourceParts = [input.utmSource, input.utmCampaign, input.utmContent]
    .map(part => part?.trim())
    .filter(Boolean);
  return {
    firstName,
    fullName: `${firstName} ${input.lastName.trim()}`.trim(),
    businessName: input.businessName.trim(),
    businessType: input.businessType.trim(),
    email: input.email.trim(),
    phone: input.phone.trim(),
    timeline: input.timeline,
    timelineLabel: labelFor(FUNNEL_TIMELINES, input.timeline),
    revenue: input.revenue,
    revenueLabel: labelFor(FUNNEL_REVENUES, input.revenue),
    source: sourceParts.length
      ? `Ad funnel (${sourceParts.join(" / ")})`
      : page === "home"
        ? "Website (jeristotleproductions.com homepage)"
        : `Ad funnel (jeristotleproductions.com/${page})`,
    utmSource: input.utmSource?.trim() || undefined,
    utmCampaign: input.utmCampaign?.trim() || undefined,
    utmContent: input.utmContent?.trim() || undefined,
    qualified: isQualifiedLead(input),
    // Every lead who submits is treated as OK to text (see SMS_CONSENT_TEXT).
    smsConsent: true,
    page,
  };
}

// Shape stored in the existing projectInquiries table.
export function funnelLeadRecord(lead: FunnelLead) {
  return {
    fullName: lead.fullName,
    businessName: lead.businessName,
    email: lead.email,
    phone: lead.phone || undefined,
    projectType: lead.page === "home" ? "Website homepage form" : `Ad funnel (/${lead.page})`,
    promotionGoal: lead.businessType.slice(0, 140),
    investment: `Annual revenue: ${lead.revenueLabel}`.slice(0, 100),
    timeline: lead.timelineLabel.slice(0, 100),
    goals: lead.qualified
      ? "Ad funnel lead. Qualified and sent to the booking calendar."
      : "Ad funnel lead. Unqualified (below the calendar cutoff); sent to the booking calendar too.",
    discoverySource: lead.source.slice(0, 160),
  };
}

// Payload posted to the GoHighLevel inbound webhook for every lead.
// Flat keys so they are easy to map in a GHL workflow ("Inbound Webhook" trigger).
export function ghlLeadPayload(lead: FunnelLead, submittedAt = new Date()) {
  const [firstName, ...rest] = lead.fullName.split(" ");
  return {
    first_name: firstName || lead.firstName,
    last_name: rest.join(" "),
    full_name: lead.fullName,
    email: lead.email,
    phone: lead.phone,
    company_name: lead.businessName,
    business_type: lead.businessType,
    annual_revenue: lead.revenueLabel,
    wants_to_start: lead.timelineLabel,
    lead_status: lead.qualified ? "Qualified" : "Unqualified",
    qualified: lead.qualified,
    source: lead.source,
    utm_source: lead.utmSource || "",
    utm_campaign: lead.utmCampaign || "",
    utm_content: lead.utmContent || "",
    funnel:
      lead.page === "home"
        ? "jeristotleproductions.com (homepage)"
        : `jeristotleproductions.com/${lead.page}`,
    sms_consent: lead.smsConsent ? "Yes" : "No",
    sms_consent_text: lead.smsConsent ? SMS_CONSENT_TEXT : "",
    sms_consent_at: lead.smsConsent ? submittedAt.toISOString() : "",
    tags: [
      "ad funnel",
      ...(lead.page === "system" ? ["system funnel"] : []),
      ...(lead.page === "home" ? ["homepage"] : []),
      lead.qualified ? "qualified" : "unqualified",
      ...(lead.smsConsent ? ["sms opt-in"] : []),
    ],
    submitted_at: submittedAt.toISOString(),
  };
}
