import { z } from "zod";
import { GUIDE_SLUGS, findGuide } from "../../shared/guides";
import { publicProcedure, router } from "../_core/trpc";
import { notifyJeremyOfSignup, sendGuideDelivery } from "../guidesEmail";
import { sendGuideLeadToGhl } from "../guidesGhl";
import { logGuideEvent, upsertSubscriber } from "../guidesStore";

const sourceFields = {
  utmSource: z.string().trim().max(50).optional(),
  utmCampaign: z.string().trim().max(50).optional(),
  utmContent: z.string().trim().max(50).optional(),
};

export const guidesRouter = router({
  view: publicProcedure
    .input(z.object({ guide: z.enum(GUIDE_SLUGS), ...sourceFields }))
    .mutation(async ({ input }) => {
      await logGuideEvent({
        type: "view",
        guide: input.guide,
        source: input.utmSource || "direct",
        campaign: input.utmCampaign || "",
      }).catch(error => console.warn("[Guides] view log failed", error));
      return { ok: true } as const;
    }),

  signup: publicProcedure
    .input(
      z.object({
        guide: z.enum(GUIDE_SLUGS),
        firstName: z.string().trim().min(1).max(60),
        email: z.string().trim().email().max(320),
        website: z.string().max(0).optional(), // honeypot
        ...sourceFields,
      })
    )
    .mutation(async ({ input }) => {
      const guide = findGuide(input.guide)!;
      const source = input.utmSource || "direct";
      const campaign = input.utmCampaign || "";
      const { subscriber, isNew } = await upsertSubscriber({
        email: input.email,
        firstName: input.firstName,
        guide: guide.slug,
        source,
        campaign,
      });
      await logGuideEvent({ type: "signup", guide: guide.slug, source, campaign, isNew }).catch(
        () => undefined
      );

      const [delivery, notice, ghl] = await Promise.allSettled([
        sendGuideDelivery(subscriber, guide.slug),
        notifyJeremyOfSignup(subscriber, guide.slug, source, campaign, isNew),
        sendGuideLeadToGhl(subscriber, guide.slug, source, campaign, input.utmContent || ""),
      ]);
      if (delivery.status === "rejected") console.warn("[Guides] delivery email failed", delivery.reason);
      if (notice.status === "rejected") console.warn("[Guides] owner notice failed", notice.reason);
      if (ghl.status === "rejected") console.warn("[Guides] GHL webhook failed", ghl.reason);

      return {
        success: true,
        pdf: guide.pdf,
        emailed: delivery.status === "fulfilled" && delivery.value.sent,
      } as const;
    }),
});
