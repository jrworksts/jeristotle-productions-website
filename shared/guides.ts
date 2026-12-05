// Free guides (lead magnets) behind a name + email form at /guides/:slug.
// Comment-to-DM replies link here instead of straight to the PDF, so every
// download joins the nurture list and is tagged by guide and source.

export type Guide = {
  slug: string;
  keywords: string[]; // comment keywords that point to this guide
  title: string;
  eyebrow: string;
  hook: string;
  subtitle: string;
  inside: string[];
  pdf: string; // public path of the PDF
  cover: string; // public path of the page-1 image used on the book mockup
  pages: number;
};

export const GUIDES: Guide[] = [
  {
    slug: "map",
    keywords: ["MAP", "WORLD", "OFFER", "FLIGHT PLAN", "FUTURE"],
    title: "The Content-to-Customer Map",
    eyebrow: "Free guide",
    hook: "Stop posting random content. Map what your customer needs to see before they call.",
    subtitle:
      "The five things a customer needs to understand before they are ready to talk, with post ideas, a fill-in map and a balance check.",
    inside: [
      "The five content categories every local business needs",
      "Post ideas for each one, ready to film",
      "A fill-in map for your own business",
      "A balance check: tally your last 10 posts and see the gaps",
    ],
    pdf: "/guides/content-to-customer-map.pdf",
    cover: "/guides/covers/map.jpg",
    pages: 6,
  },
  {
    slug: "system",
    keywords: ["SYSTEM", "RED PILL", "PATH"],
    title: "The Content-to-Conversation Framework",
    eyebrow: "Free framework",
    hook: "Views are nice. Conversations pay the bills.",
    subtitle:
      "The five pieces that turn attention into real conversations with customers, and a worksheet to find where your path is leaking.",
    inside: [
      "The one-sentence test for your offer",
      "The five pieces of a content-to-conversation path",
      "Good vs. weak examples for each piece",
      "A worksheet to find exactly where your path is leaking",
    ],
    pdf: "/guides/content-to-conversation-framework.pdf",
    cover: "/guides/covers/system.jpg",
    pages: 6,
  },
  {
    slug: "four",
    keywords: ["FOUR"],
    title: "The Four Questions Checklist",
    eyebrow: "Free checklist",
    hook: "Most posts only answer one question. The ones that sell answer four.",
    subtitle:
      "Attention, trust, urgency, action. Four questions every post should answer before it goes live, plus a one-page checklist to use on every post.",
    inside: [
      "The four questions every post should answer",
      "What each one means and how to show it in a post",
      "A one-page checklist to run before you publish",
    ],
    pdf: "/guides/four-questions-checklist.pdf",
    cover: "/guides/covers/four.jpg",
    pages: 4,
  },
  {
    slug: "sequence",
    keywords: ["SEQUENCE"],
    title: "The Five-Part Content Sequence",
    eyebrow: "Free training plan",
    hook: "Every punch sets up the next one. Your content should too.",
    subtitle:
      "Introduce the problem, explain the solution, show why you are different, handle objections, and give a clear next step. With an example and a planner.",
    inside: [
      "The five-part order that turns posts into a sales process",
      "Hook starters for every step",
      "A worked example from a local business",
      "A planner for your next five posts",
    ],
    pdf: "/guides/five-part-content-sequence.pdf",
    cover: "/guides/covers/sequence.jpg",
    pages: 5,
  },
  {
    slug: "engine",
    keywords: ["ENGINE"],
    title: "Before You Spend on Ads",
    eyebrow: "Free checklist",
    hook: "Ads are gasoline. Make sure you have an engine first.",
    subtitle:
      "The five things that should be in place before you put more money behind ads, a yes or no readiness check, and the numbers to track once you launch.",
    inside: [
      "The five things to build before you boost or run ads",
      "A yes or no readiness check",
      "The numbers to track once your ads are live",
    ],
    pdf: "/guides/before-you-spend-on-ads.pdf",
    cover: "/guides/covers/engine.jpg",
    pages: 5,
  },
  {
    slug: "diagnose",
    keywords: ["DIAGNOSE"],
    title: "The Three-Problem Diagnostic",
    eyebrow: "Free diagnostic",
    hook: "Most marketing problems are one of three. Find yours before you spend another dollar.",
    subtitle:
      "Awareness, differentiation, or follow-up. Find the problem that is actually holding your marketing back.",
    inside: [
      "The three problems behind most stalled marketing",
      "Symptom checklists for each one",
      "A scoring sheet that points to your first fix",
    ],
    pdf: "/guides/three-problem-diagnostic.pdf",
    cover: "/guides/covers/diagnose.jpg",
    pages: 5,
  },
];

export function findGuide(slug: string | undefined): Guide | undefined {
  if (!slug) return undefined;
  const key = slug.toLowerCase();
  return GUIDES.find(guide => guide.slug === key);
}

export const GUIDE_SLUGS = GUIDES.map(guide => guide.slug) as [string, ...string[]];

export const GUIDE_CONSENT_TEXT =
  "We'll email you the guide, plus practical marketing tips from Jeristotle Productions. Unsubscribe anytime.";
