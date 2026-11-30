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

    try {
      const sent = await sendFunnelLeadEmail(lead);
      if (sent.configured && sent.sent) {
        console.log(`[Funnel] Lead email sent: ${sent.messageId}`);
      }
    } catch (error) {
      console.warn("[Funnel] Lead email unavailable; lead was saved.", error);
    }

    return { success: true, qualified: lead.qualified, inquiryId: result.id } as const;
  }),
});
