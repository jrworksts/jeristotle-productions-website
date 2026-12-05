import { trpc } from "@/lib/trpc";
import { newMetaEventId, trackStandard } from "@/lib/metaPixel";
import { JERISTOTLE_LOGO_URL as logo } from "@shared/brandAssets";
import { CONSULTATION_CALENDAR_URL } from "@shared/const";
import { GUIDE_CONSENT_TEXT, findGuide, type Guide as GuideType } from "@shared/guides";
import { readFunnelSource } from "@shared/funnel";
import { ArrowRight, Check, Download, Loader2, Mail } from "lucide-react";
import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useRoute } from "wouter";
import NotFound from "./NotFound";

// Free guide landing page: book mockup of the PDF + name/email form.
// Comment-to-DM replies link here with UTM tags (utm_campaign = keyword).

const inputClass =
  "w-full rounded-md border border-white/15 bg-white/[0.06] px-4 py-4 text-base text-white outline-none transition-colors placeholder:text-white/40 focus:border-[#ffb627]";

function Book({ guide }: { guide: GuideType }) {
  return (
    <div className="guide-book-stage" aria-hidden="true">
      <div className="guide-book">
        <img className="guide-book-cover" src={guide.cover} alt="" />
        <div className="guide-book-pages" />
        <div className="guide-book-back" />
      </div>
      <div className="guide-book-shadow" />
    </div>
  );
}

export default function GuidePage() {
  const [, params] = useRoute("/guides/:slug");
  const guide = findGuide(params?.slug);
  const source = useMemo(() => readFunnelSource(window.location.search), []);
  const [firstName, setFirstName] = useState("");
  const [email, setEmail] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [done, setDone] = useState<{ pdf: string; emailed: boolean } | null>(null);
  const viewed = useRef(false);

  const view = trpc.guides.view.useMutation();
  const signup = trpc.guides.signup.useMutation({
    onSuccess: result => {
      trackStandard("Lead", { content_name: guide?.title, content_category: "guide" }, newMetaEventId());
      setDone({ pdf: result.pdf, emailed: result.emailed });
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    onError: () => toast.error("Something went wrong. Please try again."),
  });

  useEffect(() => {
    if (!guide) return;
    document.title = `${guide.title} | Free from Jeristotle Productions`;
    document
      .querySelector<HTMLMetaElement>('meta[name="description"]')
      ?.setAttribute("content", guide.subtitle);
    if (!viewed.current) {
      viewed.current = true;
      view.mutate({ guide: guide.slug, ...source });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guide?.slug]);

  if (!guide) return <NotFound />;

  const valid = firstName.trim().length > 0 && /\S+@\S+\.\S+/.test(email);
  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!valid || signup.isPending) return;
    signup.mutate({
      guide: guide.slug,
      firstName: firstName.trim(),
      email: email.trim(),
      website: honeypot,
      ...source,
    });
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#050505] text-white">
      <header className="border-b border-white/10">
        <a href="/" className="mx-auto flex h-16 max-w-5xl items-center justify-center gap-3 px-5">
          <img alt="Jeristotle Productions mark" className="h-10 w-10 object-contain" src={logo} />
          <div className="leading-none">
            <span className="block text-[13px] font-black uppercase tracking-[0.16em]">Jeristotle</span>
            <span className="mt-1 block text-[8px] font-bold uppercase tracking-[0.42em] text-[#ffb627]">
              Productions
            </span>
          </div>
        </a>
      </header>

      <main className="mx-auto grid max-w-5xl items-center gap-10 px-5 pb-16 pt-12 md:grid-cols-[1fr_1.05fr] md:gap-14 md:pt-16">
        <div>
          <Book guide={guide} />
        </div>

        <section>
          {done ? (
            <div>
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-[#ffb627] text-black">
                <Check className="h-6 w-6" />
              </div>
              <h1 className="font-display text-4xl font-extrabold uppercase leading-[0.95] tracking-tight sm:text-5xl">
                It's yours, <span className="text-[#ffb627]">{firstName.trim() || "friend"}.</span>
              </h1>
              <p className="mt-5 text-base leading-7 text-white/70">
                {done.emailed
                  ? `We also emailed a copy to ${email.trim()}, so you'll always have it.`
                  : "Download it below. Your email copy is on its way."}{" "}
                Over the next week and a half you'll get five short emails, one for each step of a
                content sequence that turns viewers into customers.
              </p>
              <a
                href={done.pdf}
                target="_blank"
                rel="noopener"
                className="mt-7 flex w-full items-center justify-center gap-2 rounded-full bg-[#ffb627] px-6 py-4 text-sm font-extrabold uppercase tracking-[0.14em] text-black"
              >
                <Download className="h-4 w-4" /> Open {guide.title}
              </a>
              <div className="mt-8 rounded-xl border border-white/10 bg-[#0b0b0b] p-5">
                <p className="flex items-center gap-2 text-sm font-bold text-[#ffb627]">
                  <Mail className="h-4 w-4" /> One favor
                </p>
                <p className="mt-2 text-sm leading-6 text-white/70">
                  Reply to that email and tell us what you sell and who you sell it to. Jeremy reads
                  every reply.
                </p>
              </div>
              <a
                href={CONSULTATION_CALENDAR_URL}
                className="mt-6 inline-flex items-center gap-2 text-sm font-bold uppercase tracking-[0.12em] text-white/80 underline-offset-4 hover:underline"
              >
                Want a second set of eyes? Book a free strategy session <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          ) : (
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.3em] text-[#ffb627]">
                {guide.eyebrow} &middot; {guide.pages} pages
              </p>
              <h1 className="mt-3 font-display text-4xl font-extrabold uppercase leading-[0.95] tracking-tight sm:text-5xl">
                {guide.title}
              </h1>
              <p className="mt-4 text-lg font-semibold leading-7 text-white">{guide.hook}</p>
              <ul className="mt-5 space-y-2.5">
                {guide.inside.map(item => (
                  <li key={item} className="flex gap-3 text-[15px] leading-6 text-white/75">
                    <span className="mt-2 h-2 w-2 shrink-0 bg-[#ffb627]" />
                    {item}
                  </li>
                ))}
              </ul>

              <form onSubmit={onSubmit} className="mt-7 space-y-3" noValidate>
                <input
                  className={inputClass}
                  placeholder="First name"
                  autoComplete="given-name"
                  value={firstName}
                  onChange={e => setFirstName(e.target.value)}
                  maxLength={60}
                  aria-label="First name"
                />
                <input
                  className={inputClass}
                  placeholder="Email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  maxLength={320}
                  aria-label="Email"
                />
                <input
                  className="hidden"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={e => setHoneypot(e.target.value)}
                  aria-hidden="true"
                  name="website"
                />
                <button
                  type="submit"
                  disabled={!valid || signup.isPending}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#ffb627] px-6 py-4 text-sm font-extrabold uppercase tracking-[0.14em] text-black transition-opacity disabled:opacity-40"
                >
                  {signup.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      Send me the guide <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
                <p className="text-center text-xs leading-5 text-white/45">{GUIDE_CONSENT_TEXT}</p>
              </form>
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-white/10 py-8 text-center">
        <p className="font-serif text-2xl italic text-[#ffb627]">Small business doesn't have to look small.</p>
        <p className="mt-2 text-xs uppercase tracking-[0.2em] text-white/40">
          <a href="/privacy-policy" className="hover:text-white/70">Privacy</a> &middot; Jeristotle Productions &middot; Corpus Christi, Texas
        </p>
      </footer>
    </div>
  );
}
