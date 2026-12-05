// Emails for the free-guide funnel: the instant delivery email and the
// five-step welcome sequence (one email per step of the content sequence,
// each with a short story). Sent from jeremy@ through the site's Gmail
// transport so replies land in Jeremy's inbox.
import { CONSULTATION_CALENDAR_URL, JERISTOTLE_EMAIL } from "../shared/const";
import { findGuide } from "../shared/guides";
import { sendJeristotleHtmlEmail } from "./inquiryEmail";
import type { GuideSubscriber } from "./guidesStore";

const SITE = "https://jeristotleproductions.com";
const SLOGAN = "Small business doesn't have to look small.";

const esc = (v: string) =>
  v.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

export function postalAddress(): string | null {
  const value = process.env.GUIDES_POSTAL_ADDRESS?.trim();
  return value ? value : null;
}

export const unsubscribeUrl = (sub: GuideSubscriber) =>
  `${SITE}/guides/unsubscribe/${sub.token}`;

type Block = { p?: string; h?: string; button?: { label: string; href: string } };

function render(sub: GuideSubscriber, preheader: string, blocks: Block[], _marketing: boolean) {
  const address = postalAddress();
  const htmlBlocks = blocks
    .map(b => {
      if (b.h)
        return `<p style="margin:26px 0 8px;color:#8a5d00;font-size:12px;font-weight:800;letter-spacing:1.6px;text-transform:uppercase;">${esc(b.h)}</p>`;
      if (b.button)
        return `<p style="margin:24px 0;"><a href="${esc(b.button.href)}" style="display:inline-block;background:#ffb627;color:#111111;font-weight:800;font-size:15px;text-decoration:none;padding:14px 26px;border-radius:999px;">${esc(b.button.label)}</a></p>`;
      return `<p style="margin:0 0 16px;color:#1d1d1d;font-size:16px;line-height:1.65;">${esc(b.p || "")}</p>`;
    })
    .join("\n");
  const footer = [
    `You're getting this because you downloaded a free guide from Jeristotle Productions.`,
    `<a href="${esc(unsubscribeUrl(sub))}" style="color:#8b867c;">Unsubscribe</a>`,
    address ? esc(address) : "",
  ]
    .filter(Boolean)
    .join(" &middot; ");
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"></head>
<body style="margin:0;background:#f4f1e9;font-family:Arial,Helvetica,sans-serif;">
<div style="display:none;max-height:0;overflow:hidden;">${esc(preheader)}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f4f1e9;padding:24px 12px;"><tr><td align="center">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#ffffff;border:1px solid #e4ddcc;">
<tr><td style="height:6px;background:#ffb627;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:22px 34px 0;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr>
<td style="vertical-align:middle;color:#8a5d00;font-size:11px;font-weight:800;letter-spacing:2px;text-transform:uppercase;">Jeristotle Productions</td>
<td align="right" style="vertical-align:middle;"><img src="${SITE}/brand/jeristotle-logo.png" width="52" height="52" alt="Jeristotle Productions" style="display:block;width:52px;height:52px;border:0;"></td>
</tr></table>
<div style="height:1px;background:#ece7dc;margin-top:16px;"></div>
</td></tr>
<tr><td style="padding:26px 34px 10px;">
${htmlBlocks}
<p style="margin:26px 0 0;color:#1d1d1d;font-size:16px;line-height:1.5;"><em>${esc(SLOGAN)}</em></p>
<p style="margin:22px 0 0;color:#111111;font-size:20px;font-weight:800;line-height:1.3;">Jeremy &ldquo;Jeristotle&rdquo; Wells</p>
<p style="margin:2px 0 0;color:#5b574f;font-size:14px;line-height:1.5;">Jeristotle Productions</p>
</td></tr>
<tr><td style="padding:18px 34px 26px;color:#8b867c;font-size:12px;line-height:1.6;border-top:1px solid #ece7dc;">${footer}</td></tr>
</table></td></tr></table></body></html>`;
  const text = [
    ...blocks.map(b =>
      b.h ? `\n${b.h.toUpperCase()}` : b.button ? `${b.button.label}: ${b.button.href}` : b.p || ""
    ),
    "",
    SLOGAN,
    "",
    'Jeremy "Jeristotle" Wells',
    "Jeristotle Productions",
    "",
    `Unsubscribe: ${unsubscribeUrl(sub)}`,
    address || "",
  ].join("\n\n");
  return { html, text };
}

const hi = (sub: GuideSubscriber) => (sub.firstName ? `Hey ${sub.firstName},` : "Hey there,");

// 1) Instant delivery of the guide they asked for.
export function buildGuideDeliveryEmail(sub: GuideSubscriber, slug: string) {
  const guide = findGuide(slug);
  if (!guide) throw new Error(`Unknown guide ${slug}`);
  const subject = `Your copy of ${guide.title}`;
  const { html, text } = render(
    sub,
    "Here's your guide, plus where to start.",
    [
      { p: hi(sub) },
      { p: `Here's ${guide.title}, as promised.` },
      { button: { label: "Download the guide", href: `${SITE}${guide.pdf}` } },
      { p: guide.slug === "map"
          ? "Start with the balance check. Tally your last 10 posts and the gaps will tell you what to make next."
          : guide.slug === "system"
            ? "Start with the one-sentence test. If you can't finish that sentence, that's where your content is leaking."
            : guide.slug === "four"
              ? "Run your next post through the checklist before you publish. Most posts only answer the first question."
              : guide.slug === "sequence"
                ? "Use the planner to map your next five posts, then publish them in order."
                : guide.slug === "engine"
                  ? "Work through the readiness check. If any box in steps 1 to 4 is empty, fix that before you add budget."
                  : "Tick the symptoms that sound like you. The column with the most ticks is where to start." },
      { p: "Over the next week and a half I'll send you five short emails, one for each step of a content sequence that actually turns viewers into customers. Each one has a story behind it and one small thing to try." },
      { p: "One favor: hit reply and tell me what you sell and who you sell it to. I read every reply, and it helps me send you things that fit your business." },
    ],
    false
  );
  return { subject, html, text };
}

// 2) The five-step welcome sequence.
const WELCOME: { subject: string; preheader: string; body: (sub: GuideSubscriber) => Block[] }[] = [
  {
    subject: "Step 1: The first view is not the whole story",
    preheader: "What I thought of Corpus Christi the first time I saw it.",
    body: sub => [
      { p: hi(sub) },
      { p: "The first time I drove into Corpus Christi, I came in past the refineries before the bridge. I remember thinking, what did I just agree to?" },
      { p: "Then we crossed into downtown and spent time at Harrison's Landing, right on the water. The city started making sense. One year turned into ten, and I'm still here because I love this place." },
      { p: "Here's why I'm telling you this. Your customers get a first view of your business too, usually a few seconds of a post. If that first view is your logo and a list of services, most people keep driving." },
      { h: "Step 1: Hit their problem" },
      { p: "Open with the problem your customer already feels, in their words. Not what you do. What they're dealing with. That's what makes someone stop and look closer." },
      { p: "Try this: write down the three questions customers ask you most before they buy. Each one is the opening line of a post." },
      { p: "Reply and tell me the question you hear the most. I'm curious." },
    ],
  },
  {
    subject: "Step 2: Nobody buys the truck",
    preheader: "What a food truck taught me about showing the fix.",
    body: sub => [
      { p: hi(sub) },
      { p: "I originally came to Corpus to help two friends start a food truck called Munchies. I helped run it and set up its digital presence." },
      { p: "Something you learn fast with a food truck: nobody buys the truck. They buy lunch, solved. Good food, right there, right now. The truck is just how it gets to them." },
      { p: "A lot of business content talks about the truck. The equipment, the services, the years in business. Customers want to see the lunch." },
      { h: "Step 2: Show the fix" },
      { p: "Once you've named the problem, show what it looks like when it's solved. The finished job. The happy customer walking out. The before and after. Show it, don't list it." },
      { p: "Try this: film 30 seconds of the moment your customer's problem gets solved. No script, just the result." },
    ],
  },
  {
    subject: "Step 3: Let someone else say it",
    preheader: "Where the name Jeristotle actually came from.",
    body: sub => [
      { p: hi(sub) },
      { p: "People ask about the name, so here's the story. Years ago I was in a hip hop group with a friend. When I started making music on my own, I had a habit of posting philosophical thoughts and life advice." },
      { p: "After one of those posts, my friend commented, \"Jeristotle strikes again.\" Jeremy plus Aristotle. I liked it, so I kept it. That was about fifteen years ago." },
      { p: "I couldn't have named myself that. It only worked because someone else said it. That's how proof works in marketing too." },
      { h: "Step 3: Give them proof" },
      { p: "You saying you're great is a claim. A customer saying it is proof. Reviews, testimonials, real photos of real work, numbers you can back up. Let other people make your case." },
      { p: "Try this: screenshot your best review this week and post it with one sentence about the customer behind it." },
    ],
  },
  {
    subject: "Step 4: My first album came out when I was 40",
    preheader: "Every doubt in my head, and what I did with them.",
    body: sub => [
      { p: hi(sub) },
      { p: "I put out my first album at 40. Before I did, I heard every doubt you can imagine, mostly from myself. Too old. Too late. Who's going to listen?" },
      { p: "What helped was saying the doubts out loud and answering them one at a time. Once they were answered, they stopped running the show." },
      { p: "Your customers have doubts too. Is it worth the price? Do I have time for this? Will it actually work for a business like mine? If your content doesn't answer those, they decide on their own, and usually they decide no." },
      { h: "Step 4: Answer the doubt" },
      { p: "Name the reasons people hesitate, and answer them honestly in your content before anyone has to ask." },
      { p: "Try this: list the top three reasons people don't buy from you. Make one short post answering each." },
      { p: "If you're not sure what's holding people back, reply and tell me about your business. I'll tell you what I'd guess." },
    ],
  },
  {
    subject: "Step 5: One clear next step (and welcome)",
    preheader: "You shouldn't have to buy something to start a conversation.",
    body: sub => [
      { p: hi(sub) },
      { p: "Here's something I believe: you shouldn't have to buy something to start a conversation. That's why at Jeristotle Productions we start with a free strategy session. I'd rather understand your business than sell you something you don't need." },
      { p: "That's also the last step of the sequence. After all the attention, the fix, the proof and the answers, people still need to know exactly what to do next. One step. Not five options." },
      { h: "Step 5: Give one clear next step" },
      { p: "End every post with one action: call, book, comment a word, visit the shop. Make it obvious and make it easy." },
      { p: "Put the five steps together and you have what big brands have always had: a plan behind every post. That's what makes a BIG Small Business. A small business that runs on big-business playbooks." },
      { p: "If you'd like a second set of eyes on your plan, here's my next step for you:" },
      { button: { label: "Book a free strategy session", href: CONSULTATION_CALENDAR_URL } },
      { p: "Or just hit reply. From here on I'll send you practical ideas every so often, nothing more. Welcome to #BIGSmallBusiness." },
    ],
  },
];

export const WELCOME_COUNT = WELCOME.length;

export function buildWelcomeEmail(sub: GuideSubscriber, step: number) {
  const item = WELCOME[step - 1];
  if (!item) throw new Error(`No welcome email ${step}`);
  const { html, text } = render(sub, item.preheader, item.body(sub), true);
  return { subject: item.subject, html, text };
}

const listHeaders = (sub: GuideSubscriber) => ({
  "List-Unsubscribe": `<${unsubscribeUrl(sub)}>, <mailto:${JERISTOTLE_EMAIL}?subject=unsubscribe>`,
  "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
});

export async function sendGuideDelivery(sub: GuideSubscriber, slug: string) {
  const m = buildGuideDeliveryEmail(sub, slug);
  return sendJeristotleHtmlEmail({ to: sub.email, ...m, headers: listHeaders(sub) });
}

export async function sendWelcome(sub: GuideSubscriber, step: number) {
  const m = buildWelcomeEmail(sub, step);
  return sendJeristotleHtmlEmail({ to: sub.email, ...m, headers: listHeaders(sub) });
}

export async function notifyJeremyOfSignup(sub: GuideSubscriber, slug: string, source: string, campaign: string, isNew: boolean) {
  const guide = findGuide(slug);
  const subject = `New guide signup: ${guide?.title || slug} (${sub.firstName || sub.email})`;
  const text = [
    `${sub.firstName || "Someone"} <${sub.email}> downloaded ${guide?.title || slug}.`,
    `Source: ${source || "direct"} / ${campaign || "-"}`,
    isNew ? "New subscriber: the 5-email welcome sequence starts tomorrow." : `Returning subscriber. Guides so far: ${sub.guides.join(", ")}.`,
  ].join("\n");
  return sendJeristotleHtmlEmail({
    to: JERISTOTLE_EMAIL,
    replyTo: sub.email,
    subject,
    text,
    html: `<pre style="font-family:Arial,sans-serif;font-size:14px;white-space:pre-wrap;">${esc(text)}</pre>`,
  });
}
