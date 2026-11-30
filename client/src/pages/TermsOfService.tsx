import { JERISTOTLE_EMAIL } from "@shared/const";
import { JERISTOTLE_LOGO_URL as logo } from "@shared/brandAssets";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import React, { useEffect } from "react";

const UPDATED = "November 30, 2026";

const sections = [
  {
    id: "agreement",
    title: "Agreement to these terms",
    paragraphs: [
      "These Terms of Service govern your use of jeristotleproductions.com, our chat and scheduling tools, and the text-message program described below. By using the website or opting in to messages, you agree to these terms and to our Privacy Policy. If you do not agree, please do not use the website or opt in to messages.",
      "These terms cover the website and our communications. Production, marketing, and advisory work is governed by a separate written proposal, statement of work, or agreement signed by both parties. If those documents conflict with these terms, the signed project agreement controls.",
    ],
  },
  {
    id: "services",
    title: "Our services and consultations",
    paragraphs: [
      "Jeristotle Productions provides content strategy, video and photo production, promotion, lead capture, follow-up systems, and related marketing services for businesses and organizations. Information on this website describes our services in general and is not an offer or a quote.",
      "Complimentary strategy sessions and consultations are offered at our discretion and do not create an obligation for either party. Pricing, scope, deliverables, timelines, payment terms, and usage rights are set only in a written proposal or agreement.",
      "We describe past projects and reported results to show our work. Views, reach, leads, attendance, sales, and other outcomes depend on many factors outside our control, and past results do not guarantee future results.",
    ],
  },
  {
    id: "sms",
    title: "Text message (SMS) terms",
    paragraphs: [
      "Program: Jeristotle Productions appointment and customer care messages. When you provide your mobile number and check the SMS consent box in our website chat widget or on our scheduling page, you agree to receive text messages from Jeristotle Productions about your inquiry and appointments, including booking confirmations, consultation and meeting reminders, rescheduling notices, and replies to questions you send us.",
      "Message frequency varies based on your appointments and conversations. Message and data rates may apply. Consent to receive text messages is not a condition of purchasing any service.",
      "To stop receiving messages, reply STOP to any message. You will receive one confirmation and no further messages unless you opt in again. For help, reply HELP or email us at the address below.",
      "Mobile carriers are not liable for delayed or undelivered messages. Mobile numbers and SMS opt-in information are not sold or shared with third parties or affiliates for their marketing or promotional purposes. See our Privacy Policy for how we handle your information.",
    ],
  },
  {
    id: "use",
    title: "Using this website",
    paragraphs: [
      "You agree to use the website lawfully and to provide accurate information when you contact us or book a meeting. You may not misuse the website, attempt to access non-public areas or systems, interfere with its operation, submit spam or malicious content, or collect information about other users.",
      "We may change, suspend, or remove any part of the website, including chat, scheduling, or contact tools, at any time.",
    ],
  },
  {
    id: "ip",
    title: "Content and intellectual property",
    paragraphs: [
      "The website, including its text, design, logos, videos, photographs, and other creative work, is owned by Jeristotle Productions or used with permission from clients and partners. You may view and share links to the website for personal or internal business purposes. You may not copy, download, edit, republish, or use our content or our clients' content for other purposes without written permission.",
      "Ownership and usage rights for work we create for a client are defined in that client's project agreement.",
    ],
  },
  {
    id: "third-party",
    title: "Third-party tools and links",
    paragraphs: [
      "The website uses third-party services, such as our LeadConnector chat and scheduling tools, embedded video players, and fonts and analytics providers. Your use of those services may also be subject to their own terms and privacy policies. Links to other websites are provided for convenience; we are not responsible for their content or practices.",
    ],
  },
  {
    id: "liability",
    title: "Disclaimers and limitation of liability",
    paragraphs: [
      "The website and its content are provided \u201cas is\u201d and \u201cas available.\u201d To the fullest extent permitted by law, we disclaim all warranties, express or implied, including fitness for a particular purpose and non-infringement, and we do not guarantee that the website will be uninterrupted or error-free.",
      "To the fullest extent permitted by law, Jeristotle Productions will not be liable for any indirect, incidental, special, consequential, or punitive damages, or for lost profits, revenue, or data, arising from your use of the website or our messages. Nothing in these terms limits liability that cannot be limited under applicable law.",
    ],
  },
  {
    id: "law",
    title: "Governing law",
    paragraphs: [
      "These terms are governed by the laws of the State of Texas, without regard to its conflict-of-law rules. Any dispute relating to the website or these terms will be brought in the state or federal courts located in Nueces County, Texas, unless a signed project agreement provides otherwise.",
    ],
  },
  {
    id: "changes",
    title: "Changes to these terms",
    paragraphs: [
      "We may update these terms from time to time. The latest version will appear on this page with its last-updated date. Continuing to use the website or our messages after an update means you accept the updated terms.",
    ],
  },
];

export default function TermsOfService() {
  useEffect(() => {
    const previousTitle = document.title;
    const description = document.querySelector<HTMLMetaElement>(
      'meta[name="description"]'
    );
    const canonical = document.querySelector<HTMLLinkElement>(
      'link[rel="canonical"]'
    );
    const previousDescription = description?.content;
    const previousCanonical = canonical?.href;
    document.title = "Terms of Service | Jeristotle Productions";
    description?.setAttribute(
      "content",
      "Terms for using the Jeristotle Productions website, chat, scheduling, and text-message program."
    );
    canonical?.setAttribute(
      "href",
      "https://jeristotleproductions.com/terms"
    );
    return () => {
      document.title = previousTitle;
      if (previousDescription !== undefined)
        description?.setAttribute("content", previousDescription);
      if (previousCanonical !== undefined)
        canonical?.setAttribute("href", previousCanonical);
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#050505] text-white">
      <a
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-[#ffb627] focus:p-3 focus:text-black"
        href="#terms-content"
      >
        Skip to terms of service
      </a>
      <header className="border-b border-white/10">
        <div className="container flex min-h-[84px] items-center justify-between gap-4 py-4">
          <a href="/" aria-label="Jeristotle Productions home">
            <img
              src={logo}
              alt="Jeristotle Productions"
              className="h-12 w-12 object-contain"
            />
          </a>
          <a
            href="/"
            className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-[#ffb627] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ffb627]"
          >
            <ArrowLeft size={16} aria-hidden="true" /> Back to website
          </a>
        </div>
      </header>
      <main
        id="terms-content"
        className="container pb-20 pt-14 sm:pb-28 sm:pt-20"
      >
        <div className="border-b border-white/15 pb-10 sm:pb-14">
          <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#ffb627]">
            Jeristotle Productions / Using our website
          </p>
          <h1 className="mt-6 font-display text-[clamp(3rem,8vw,6.5rem)] uppercase leading-[0.94] tracking-[-0.04em]">
            Terms of <span className="text-[#ffb627]">Service</span>
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-white/70">
            The rules for using our website, chat, scheduling tools, and text
            messages from our Corpus Christi content and marketing team.
          </p>
          <p className="mt-6 text-xs text-white/60">
            Last updated: {UPDATED}
          </p>
        </div>
        <div className="grid gap-10 pt-10 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-16">
          <nav
            aria-label="Terms of service sections"
            className="self-start lg:sticky lg:top-8"
          >
            <p className="mb-4 text-xs font-bold uppercase tracking-[0.16em] text-[#ffb627]">
              On this page
            </p>
            <ol className="grid gap-3">
              {sections.map((section, index) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className="flex gap-3 text-sm leading-6 text-white/65 hover:text-[#ffb627] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ffb627]"
                  >
                    <span className="font-mono text-xs text-[#ffb627]">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    {section.title}
                  </a>
                </li>
              ))}
              <li>
                <a
                  href="#terms-contact"
                  className="text-sm leading-6 text-[#ffb627] hover:text-white"
                >
                  Contact us
                </a>
              </li>
            </ol>
          </nav>
          <article className="min-w-0 max-w-3xl">
            <p className="mb-10 text-base leading-8 text-white/75">
              In these terms, “we,” “us,” and “our” mean Jeristotle Productions,
              based in Corpus Christi, Texas, and “you” means anyone who uses
              jeristotleproductions.com or opts in to our messages.
            </p>
            {sections.map((section, index) => (
              <section
                id={section.id}
                key={section.id}
                className="scroll-mt-8 border-t border-white/10 py-8 first:border-t-0 first:pt-0"
              >
                <h2 className="text-xl font-bold leading-8 text-white sm:text-2xl">
                  <span className="mr-3 font-mono text-sm text-[#ffb627]">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  {section.title}
                </h2>
                <div className="mt-5 space-y-5 text-base leading-8 text-white/75">
                  {section.paragraphs.map(paragraph => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
              </section>
            ))}
            <section
              id="terms-contact"
              className="mt-4 scroll-mt-8 border border-[#ffb627]/30 bg-[#ffb627]/5 p-6 sm:p-8"
            >
              <h2 className="text-2xl font-bold">Questions about these terms</h2>
              <p className="mt-4 text-base leading-8 text-white/75">
                Jeremy Wells
                <br />
                Jeristotle Productions
                <br />
                Corpus Christi, Texas
              </p>
              <a
                className="mt-5 inline-flex max-w-full items-center gap-2 break-all text-base font-semibold text-[#ffb627] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ffb627]"
                href={`mailto:${JERISTOTLE_EMAIL}?subject=Terms%20question`}
              >
                {JERISTOTLE_EMAIL}
                <ArrowUpRight
                  size={16}
                  className="shrink-0"
                  aria-hidden="true"
                />
              </a>
            </section>
          </article>
        </div>
      </main>
      <footer className="border-t border-white/10 bg-black py-8">
        <div className="container flex flex-col gap-4 text-xs text-white/60 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Jeristotle Productions</p>
          <nav aria-label="Footer navigation" className="flex flex-wrap gap-6">
            <a href="/" className="hover:text-[#ffb627]">
              Home
            </a>
            <a href="/privacy-policy" className="hover:text-[#ffb627]">
              Privacy Policy
            </a>
            <a href="/terms" aria-current="page" className="text-[#ffb627]">
              Terms of Service
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
