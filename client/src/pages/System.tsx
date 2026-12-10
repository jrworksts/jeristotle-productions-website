import { FunnelPage, type FunnelCopy } from "./Start";

// /system: landing page for the Customer Acquisition System ads. Same form,
// qualification, GHL webhook and Meta events as /start; only the words differ.
// Pricing stays off this page on purpose (it is covered on the call).

const SYSTEM_COPY: FunnelCopy = {
  page: "system",
  pageName: "Ad funnel /system",
  documentTitle: "Free Customer Acquisition System Demo | Jeristotle Productions",
  metaDescription:
    "See the customer acquisition system that brings in new leads, texts them within five minutes and books them on your calendar. We'll set it up for you free.",
  headline: (
    <>
      Get new customers every week,{" "}
      <span className="text-[#ffb627]">without chasing them.</span>
    </>
  ),
  subhead:
    "Ads bring in new leads. The system texts every one within five minutes, books them on your calendar and keeps following up. It runs in the background while you work. Answer 5 quick questions, and if we're a fit, Jeremy will show you how it works. We'll set it up for you free.",
  heroImage: "/manus-storage/hero-corpus-christi_07dd5f33.jpg",
  heroAlt: "Jeristotle Productions filming on the Corpus Christi waterfront",
  flowImage: "/manus-storage/system-hero_4f2a9c1e.jpg",
  flowAlt: "How it works: new lead, text in 5 minutes, call booked",
  proof: [
    { stat: "6,000+", label: "New leads for a local business this year" },
    { stat: "5 min", label: "To the first text, day or night" },
    { stat: "Corpus Christi", label: "Local Texas team" },
  ],
  contactTitle: (
    <>
      Where should we <strong>send your demo details?</strong>
    </>
  ),
  submitLabel: "Book my free demo",
  qualifiedNext: "Taking you to the calendar to pick a time for your free demo…",
};

export default function System() {
  return <FunnelPage copy={SYSTEM_COPY} />;
}
