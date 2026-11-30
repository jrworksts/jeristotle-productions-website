import { z } from "zod";
import {
  FUNNEL_REVENUES,
  FUNNEL_TIMELINES,
  buildFunnelLead,
  funnelLeadRecord,
} from "../../shared/funnel";
import { publicProcedure, router } from "../_core/trpc";
import { createProjectInquiry } from "../db";
import { sendFunnelLeadEmail } from "../funnelEmail";
import { sendLeadToGhl } from "../ghlWebhook";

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
  utmSource: z.string().trim().max(50).optional(),
  utmCampaign: z.string().trim().max(50).optional(),
  utmContent: z.string().trim().max(50).optional(),
  website: z.string().max(0).optional(), // honeypot
});

export const funnelRouter = router({
  submit: publicProcedure.input(funnelInput).mutation(async ({ input }) => {
    const lead = buildFunnelLead(input);
    const result = await createProjectInquiry(funnelLeadRecord(lead));

    // Email Jeremy and push to GoHighLevel at the same time. Either one
    // failing never blocks the other or the visitor's next step.
    const [email, ghl] = await Promise.allSettled([
      sendFunnelLeadEmail(lead),
      sendLeadToGhl(lead),
    ]);
    if (email.status === "fulfilled" && email.value.sent) {
      console.log(`[Funnel] Lead email sent: ${email.value.messageId}`);
    } else if (email.status === "rejected") {
      console.warn("[Funnel] Lead email unavailable; lead was saved.", email.reason);
    }
    if (ghl.status === "fulfilled" && ghl.value.sent) {
      console.log("[Funnel] Lead sent to GHL");
    } else if (ghl.status === "rejected") {
      console.warn("[Funnel] GHL webhook unavailable; lead was saved.", ghl.reason);
    }

    return { success: true, qualified: lead.qualified, inquiryId: result.id } as const;
  }),
});
