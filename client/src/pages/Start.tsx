import { trpc } from "@/lib/trpc";
import { JERISTOTLE_LOGO_URL as logo } from "@shared/brandAssets";
import { continueToConsultationCalendar } from "@shared/consultation";
import {
  FUNNEL_REVENUES,
  FUNNEL_TIMELINES,
  emptyFunnelAnswers,
  readFunnelSource,
  toFunnelSubmission,
  type FunnelAnswers,
  type FunnelPage,
} from "@shared/funnel";
import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";
import { type FormEvent, type ReactNode, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  newMetaEventId,
  readMetaBrowserIds,
  trackCustom,
  trackStandard,
} from "@/lib/metaPixel";

// Ad funnel landing page: one question per screen, Hormozi roadmap style.
// No site navigation on purpose. Ads point here with UTM tags.

const STEPS = 5;

// Wording for one funnel page. /start (content offer) and /system (customer
// acquisition system offer) share the same form, qualification, GHL webhook and
// Meta events; only the words and proof differ.
export type FunnelCopy = {
  page: FunnelPage;
  pageName: string; // Meta content_name, e.g. "Ad funnel /start"
  documentTitle: string;
  metaDescription: string;
  headline: ReactNode;
  subhead: string;
  heroImage: string;
  heroAlt: string;
  // Optional picture shown under the form (e.g. how the system works).
  flowImage?: string;
  flowAlt?: string;
  proof: { stat: string; label: string }[];
  contactTitle: ReactNode;
  submitLabel: string;
  qualifiedNext: string;
};

export const START_COPY: FunnelCopy = {
  page: "start",
  pageName: "Ad funnel /start",
  documentTitle: "Free Game Plan | Jeristotle Productions",
  metaDescription:
    "Answer 5 quick questions and get a free game plan to make your business look as good online as it is in person.",
  headline: (
    <>
      Get your free game plan to make your business look as good online{" "}
      <span className="text-[#ffb627]">as it is in person.</span>
    </>
  ),
  subhead:
    "Answer 5 quick questions. If we're a fit, you'll pick a time for a free strategy call with Jeremy.",
  heroImage: "/manus-storage/production-set_a38f8baf.jpg",
  heroAlt: "A Jeristotle Productions film set",
  proof: [
    { stat: "ADDY Gold", label: "2024 award-winning video team" },
    { stat: "3.5M+", label: "Views generated" },
    { stat: "Corpus Christi", label: "Local Texas team" },
  ],
  contactTitle: (
    <>
      Where should we <strong>send your game plan?</strong>
    </>
  ),
  submitLabel: "Get my game plan",
  qualifiedNext: "Taking you to the calendar to pick a time for your free strategy call…",
};


const inputClass =
  "w-full rounded-md border border-white/15 bg-white/[0.06] px-4 py-4 text-base text-white outline-none transition-colors placeholder:uppercase placeholder:tracking-[0.12em] placeholder:text-white/35 focus:border-[#ffb627]";

export default function Start() {
  return <FunnelPage copy={START_COPY} />;
}

export function FunnelPage({ copy }: { copy: FunnelCopy }) {
  useEffect(() => {
    document.title = copy.documentTitle;
    document
      .querySelector<HTMLMetaElement>('meta[name="description"]')
      ?.setAttribute("content", copy.metaDescription);
    let robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (!robots) {
      robots = document.createElement("meta");
      robots.name = "robots";
      document.head.appendChild(robots);
    }
    robots.content = "noindex";
  }, [copy]);

  return (
    <div className="min-h-screen bg-[#050505] text-white">
      <header className="border-b border-white/10">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-center gap-3 px-5">
          <img
            alt="Jeristotle Productions mark"
            className="h-10 w-10 object-contain"
            src={logo}
          />
          <div className="leading-none">
            <span className="block text-[13px] font-black uppercase tracking-[0.16em]">
              Jeristotle
            </span>
            <span className="mt-1 block text-[8px] font-bold uppercase tracking-[0.42em] text-[#ffb627]">
              Productions
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 pb-16 pt-10 sm:pt-14">
        <h1 className="text-center font-display text-[2.1rem] font-extrabold uppercase leading-[0.95] tracking-tight sm:text-6xl">
          {copy.headline}
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-center text-base leading-7 text-white/65">
          {copy.subhead}
        </p>

        <img
          alt={copy.heroAlt}
          className="mx-auto mt-8 aspect-[16/7] w-full max-w-2xl rounded-md object-cover"
          src={copy.heroImage}
        />

        <FunnelForm className="mx-auto mt-8 max-w-xl" copy={copy} />

        {copy.flowImage ? (
          <img
            alt={copy.flowAlt ?? ""}
            className="mx-auto mt-10 w-full max-w-2xl rounded-md"
            src={copy.flowImage}
          />
        ) : null}

        <ul className="mx-auto mt-10 grid max-w-xl gap-3 sm:grid-cols-3">
          {copy.proof.map(item => (
            <li
              className="flex flex-col items-center justify-center rounded-xl border border-[#ffb627]/25 bg-gradient-to-b from-[#ffb627]/[0.09] to-transparent px-4 py-6 text-center"
              key={item.label}
            >
              <span className="font-display text-[1.7rem] font-black uppercase leading-none tracking-tight text-[#ffb627]">
                {item.stat}
              </span>
              <span className="mt-2 text-[13px] leading-snug text-white/65">
                {item.label}
              </span>
            </li>
          ))}
        </ul>
        <p className="mx-auto mt-8 max-w-xl text-center text-[11px] leading-5 text-white/30">
          Results shown reflect past projects and are not a guarantee of future
          views, leads or revenue.
        </p>
      </main>
    </div>
  );
}

// The 5-question form on its own, so other pages (the homepage) can use it.
// Same qualification, GHL webhook, Meta events and calendar redirect.
export function FunnelForm({
  copy,
  className = "",
  autoFocusFirst = true,
}: {
  copy: FunnelCopy;
  className?: string;
  // Off on the homepage, where the form sits far down the page.
  autoFocusFirst?: boolean;
}) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<FunnelAnswers>({ ...emptyFunnelAnswers });
  const [done, setDone] = useState<"qualified" | "followup" | null>(null);
  const source = useMemo(() => readFunnelSource(window.location.search), []);

  const submit = trpc.funnel.submit.useMutation({
    onSuccess: (result, variables) => {
      const qualified = result.qualified;
      // Same event IDs the server sent to the Conversions API (deduplication).
      const eventId = variables.metaEventId ?? newMetaEventId();
      const params = { content_name: copy.pageName, lead_status: qualified ? "qualified" : "unqualified" };
      trackStandard("Lead", params, eventId);
      if (qualified) trackCustom("QualifiedLead", params, `${eventId}-q`);
      setDone(qualified ? "qualified" : "followup");
      // Everyone goes to the calendar (Jeremy, Dec 20). Unqualified leads are still
      // labeled Unqualified for GHL and Meta, but they can book a call too.
      window.setTimeout(() => continueToConsultationCalendar(), 1800);
    },
    onError: () =>
      toast.error("We couldn't send that yet. Please check your details and try again."),
  });

  const update = (field: keyof FunnelAnswers, value: string) =>
    setAnswers(current => ({ ...current, [field]: value }));

  const next = () => setStep(current => Math.min(current + 1, STEPS - 1));
  const back = () => setStep(current => Math.max(current - 1, 0));

  const choose = (field: "timeline" | "revenue", value: string) => {
    update(field, value);
    window.setTimeout(next, 180);
  };

  const onStepSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (step < STEPS - 1) {
      next();
      return;
    }
    submit.mutate({
      ...toFunnelSubmission(answers, source, copy.page),
      metaEventId: newMetaEventId(),
      eventSourceUrl: window.location.href.slice(0, 500),
      ...readMetaBrowserIds(),
    });
  };

  const canContinue = [
    answers.firstName.trim().length >= 1 && answers.lastName.trim().length >= 1,
    answers.businessName.trim().length >= 2 && answers.businessType.trim().length >= 2,
    Boolean(answers.timeline),
    Boolean(answers.revenue),
    /\S+@\S+\.\S+/.test(answers.email) && answers.phone.replace(/\D/g, "").length >= 10,
  ][step];

  return (
    <section className={`rounded-xl border border-[#ffb627]/40 bg-[#0b0b0b] p-6 sm:p-8 ${className}`}>
      {done ? (
        <Finished done={done} firstName={answers.firstName} qualifiedNext={copy.qualifiedNext} />
      ) : (
        <form onSubmit={onStepSubmit}>
          <div className="mb-6 flex items-center gap-3">
            {step > 0 ? (
              <button
                aria-label="Back"
                className="text-white/50 hover:text-white"
                onClick={back}
                type="button"
              >
                <ArrowLeft size={18} />
              </button>
            ) : null}
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-[#ffb627] transition-all duration-300"
                style={{ width: `${((step + 1) / STEPS) * 100}%` }}
              />
            </div>
            <span className="text-xs font-bold text-white/45">
              {step + 1}/{STEPS}
            </span>
          </div>

          {/* Honeypot: hidden from people, filled by bots. */}
          <input
            aria-hidden="true"
            autoComplete="off"
            className="hidden"
            name="website"
            onChange={event => update("website", event.target.value)}
            tabIndex={-1}
            value={answers.website}
          />

          {step === 0 ? (
            <Question title={<>What's your <strong>name?</strong></>}>
              <input
                autoComplete="given-name"
                autoFocus={autoFocusFirst}
                className={inputClass}
                onChange={event => update("firstName", event.target.value)}
                placeholder="First name"
                value={answers.firstName}
              />
              <input
                autoComplete="family-name"
                className={inputClass}
                onChange={event => update("lastName", event.target.value)}
                placeholder="Last name"
                value={answers.lastName}
              />
            </Question>
          ) : null}

          {step === 1 ? (
            <Question title={<>Tell us about your <strong>business.</strong></>}>
              <input
                autoComplete="organization"
                autoFocus
                className={inputClass}
                onChange={event => update("businessName", event.target.value)}
                placeholder="Business name"
                value={answers.businessName}
              />
              <input
                className={inputClass}
                onChange={event => update("businessType", event.target.value)}
                placeholder="What kind of business? (e.g. restaurant, gym)"
                value={answers.businessType}
              />
            </Question>
          ) : null}

          {step === 2 ? (
            <Question title={<>When do you want to <strong>get started?</strong></>}>
              {FUNNEL_TIMELINES.map(option => (
                <Choice
                  key={option.value}
                  label={option.label}
                  onClick={() => choose("timeline", option.value)}
                  selected={answers.timeline === option.value}
                />
              ))}
            </Question>
          ) : null}

          {step === 3 ? (
            <Question
              title={<>Roughly what does your business <strong>bring in per year?</strong></>}
            >
              {FUNNEL_REVENUES.map(option => (
                <Choice
                  key={option.value}
                  label={option.label}
                  onClick={() => choose("revenue", option.value)}
                  selected={answers.revenue === option.value}
                />
              ))}
            </Question>
          ) : null}

          {step === 4 ? (
            <Question title={copy.contactTitle}>
              <input
                autoComplete="email"
                autoFocus
                className={inputClass}
                inputMode="email"
                onChange={event => update("email", event.target.value)}
                placeholder="Email"
                type="email"
                value={answers.email}
              />
              <input
                autoComplete="tel"
                className={inputClass}
                inputMode="tel"
                onChange={event => update("phone", event.target.value)}
                placeholder="Phone"
                type="tel"
                value={answers.phone}
              />
              <p className="text-xs leading-5 text-white/40">
                We use your details to respond to this request. See our{" "}
                <a className="underline" href="/privacy-policy">
                  Privacy Policy
                </a>
                .
              </p>
            </Question>
          ) : null}

          {step !== 2 && step !== 3 ? (
            <>
              <button
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#ffb627] px-6 py-4 text-sm font-extrabold uppercase tracking-[0.14em] text-black transition-opacity disabled:opacity-40"
                disabled={!canContinue || submit.isPending}
                type="submit"
              >
                {submit.isPending ? (
                  <Loader2 className="animate-spin" size={18} />
                ) : step === 0 ? (
                  "Let's start"
                ) : step === STEPS - 1 ? (
                  copy.submitLabel
                ) : (
                  <>
                    Next <ArrowRight size={16} />
                  </>
                )}
              </button>
              {step === 0 ? (
                <p className="mt-3 text-center text-sm text-white/50">
                  Free. Takes about 30 seconds.
                </p>
              ) : null}
            </>
          ) : null}
        </form>
      )}
    </section>
  );
}

function Question({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <div>
      <h2 className="mb-5 text-2xl font-semibold leading-tight text-white [&_strong]:text-[#ffb627]">
        {title}
      </h2>
      <div className="grid gap-3">{children}</div>
    </div>
  );
}

function Choice({
  label,
  onClick,
  selected,
}: {
  label: string;
  onClick: () => void;
  selected: boolean;
}) {
  return (
    <button
      className={`flex w-full items-center justify-between rounded-md border px-5 py-4 text-left text-base font-semibold transition-colors ${
        selected
          ? "border-[#ffb627] bg-[#ffb627]/15 text-white"
          : "border-white/15 bg-white/[0.04] text-white/85 hover:border-[#ffb627]/70"
      }`}
      onClick={onClick}
      type="button"
    >
      {label}
      {selected ? <Check className="text-[#ffb627]" size={18} /> : null}
    </button>
  );
}

function Finished({
  done,
  firstName,
  qualifiedNext,
}: {
  done: "qualified" | "followup";
  firstName: string;
  qualifiedNext: string;
}) {
  return (
    <div className="py-4 text-center">
      <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-[#ffb627] text-black">
        <Check size={22} strokeWidth={2.5} />
      </div>
      {done === "qualified" ? (
        <>
          <h2 className="text-2xl font-semibold">You're a great fit, {firstName}.</h2>
          <p className="mt-3 text-white/65">{qualifiedNext}</p>
          <button
            className="mt-6 rounded-full bg-[#ffb627] px-6 py-3 text-sm font-extrabold uppercase tracking-[0.14em] text-black"
            onClick={() => continueToConsultationCalendar()}
            type="button"
          >
            Pick a time now
          </button>
        </>
      ) : (
        <>
          <h2 className="text-2xl font-semibold">Got it, {firstName}. Thank you.</h2>
          <p className="mt-3 text-white/65">
            Taking you to the calendar to pick a time for a quick 15-minute call…
          </p>
          <button
            className="mt-6 rounded-full bg-[#ffb627] px-6 py-3 text-sm font-extrabold uppercase tracking-[0.14em] text-black"
            onClick={() => continueToConsultationCalendar()}
            type="button"
          >
            Pick a time now
          </button>
        </>
      )}
    </div>
  );
}
