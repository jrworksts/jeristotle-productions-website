import { z } from "zod";
import {
  FUNNEL_PAGES,
  FUNNEL_REVENUES,
  FUNNEL_TIMELINES,
  buildFunnelLead,
  funnelLeadRecord,
} from "../../shared/funnel";
import { publicProcedure, router } from "../_core/trpc";
import { createProjectInquiry } from "../db";
import { sendFunnelLeadEmail } from "../funnelEmail";
import { sendLeadToGhl } from "../ghlWebhook";
import { sendMetaLeadEvents } from "../metaCapi";

const oneOf = (options: readonly { value: string }[]) =>
  z.string().refine(value => options.some(option => option.value === value));

const funnelInput = z.object({
  firstName: z.string().trim().min(1).max(60),
  lastName: z.string().trim().min(1).max(60),
  businessName: z.string().trim().min(2).max(160),
  businessType: z.string().trim().min(2).max(140),
  timeline: oneOf(FUNNEL_TIMELINES),
  revenue: oneOf(FUNNEL_REVENUES),
  email: z.string().trim().email().max(320),
  phone: z.string().trim().min(7).max(40),
  smsConsent: z.enum(["yes", ""]).optional().default(""),
  utmSource: z.string().trim().max(50).optional(),
  utmCampaign: z.string().trim().max(50).optional(),
  utmContent: z.string().trim().max(50).optional(),
  website: z.string().max(0).optional(), // honeypot
  page: z.enum(FUNNEL_PAGES).optional().default("start"),
  // Meta Pixel / Conversions API matching (all optional)
  metaEventId: z.string().trim().max(80).optional(),
  eventSourceUrl: z.string().trim().max(500).optional(),
  fbp: z.string().trim().max(200).optional(),
  fbc: z.string().trim().max(500).optional(),
});

export const funnelRouter = router({
  submit: publicProcedure.input(funnelInput).mutation(async ({ input, ctx }) => {
    const lead = buildFunnelLead(input);
    const result = await createProjectInquiry(funnelLeadRecord(lead));

    // GoHighLevel can be slow, so it runs in the background and never holds
    // up the visitor. See server/ghlWebhook.ts for timeout and retry rules.
    void sendLeadToGhl(lead)
      .then(ghl => {
        if (ghl.sent) {
          console.log(`[Funnel] Lead sent to GHL${ghl.attempts > 1 ? " (after retry)" : ""}`);
        } else if (ghl.timedOut) {
          console.warn("[Funnel] GHL webhook slow: no reply in 30s (GHL usually still receives it; check the [Pipeline] line).");
        }
      })
      .catch(error => console.warn("[Funnel] GHL webhook unavailable; lead was saved.", error));

    // Email Jeremy and report to Meta at the same time.
    // One failing never blocks the other or the visitor's next step.
    const [email, meta] = await Promise.allSettled([
      sendFunnelLeadEmail(lead),
      sendMetaLeadEvents(lead, {
        eventId: input.metaEventId,
        eventSourceUrl: input.eventSourceUrl,
        clientIp: ctx.req.ip,
        userAgent: ctx.req.get("user-agent") ?? undefined,
        fbp: input.fbp,
        fbc: input.fbc,
      }),
    ]);
    if (email.status === "fulfilled" && email.value.sent) {
      console.log(`[Funnel] Lead email sent: ${email.value.messageId}`);
    } else if (email.status === "rejected") {
      console.warn("[Funnel] Lead email unavailable; lead was saved.", email.reason);
    }
    if (meta.status === "fulfilled" && meta.value.sent) {
      console.log(`[Funnel] Lead sent to Meta CAPI: ${meta.value.response}`);
    } else if (meta.status === "rejected") {
      console.warn("[Funnel] Meta CAPI unavailable; lead was saved.", meta.reason);
    }

    return { success: true, qualified: lead.qualified, inquiryId: result.id } as const;
  }),
});
