// Receives GoHighLevel "Ad Leads" pipeline events and writes one log line
// per event, so the weekly ad report can count booked / held / won deals
// from the Render logs (GHL has no connector the report can read).
//
// GHL calls POST /api/ghl/pipeline-event?key=<secret>. The secret lives in
// the GHL_PIPELINE_WEBHOOK_SECRET environment variable on Render. If it is
// not set, the endpoint is disabled. No names, emails or phone numbers are
// logged: each deal is identified by a short one-way hash.
import crypto from "node:crypto";
import type { Request, Response } from "express";
import { pipelineEventName, sendMetaPipelineEvent, type PipelineContact } from "./metaCapi";

type Payload = Record<string, unknown>;

function pick(sources: Payload[], keys: string[]): string {
  for (const source of sources) {
    for (const key of keys) {
      const value = source?.[key];
      if (value !== undefined && value !== null && String(value).trim() !== "") {
        return String(value).trim();
      }
    }
  }
  return "";
}

function asRecord(value: unknown): Payload {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Payload) : {};
}

function shortHash(value: string): string {
  if (!value) return "";
  return crypto.createHash("sha256").update(value).digest("hex").slice(0, 10);
}

function clean(value: string, max = 60): string {
  return value.replace(/["\r\n]/g, "'").slice(0, max);
}

function keyMatches(given: unknown, expected: string): boolean {
  if (typeof given !== "string" || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function summarizePipelineEvent(body: unknown) {
  const root = asRecord(body);
  const custom = asRecord(root.customData);
  const opportunity = asRecord(root.opportunity);
  const sources = [custom, opportunity, root];

  const stage = pick(sources, ["stage", "pipeline_stage", "pipleline_stage", "pipelineStage", "stage_name"]);
  const pipeline = pick(sources, ["pipeline", "pipeline_name", "pipelineName"]);
  const status = pick(sources, ["status", "opportunity_status", "opportunityStatus"]);
  const value = pick(sources, ["value", "lead_value", "monetary_value", "monetaryValue", "opportunity_value"]);
  const source = pick(sources, ["source", "opportunity_source", "opportunitySource"]);
  const dealKey = pick(sources, ["opportunity_id", "opportunityId", "id", "contact_id", "contactId", "email"]);

  const numericValue = Number(String(value).replace(/[^0-9.]/g, ""));
  return {
    stage: clean(stage) || "unknown",
    pipeline: clean(pipeline),
    status: clean(status, 20),
    value: Number.isFinite(numericValue) ? numericValue : 0,
    source: clean(source, 40),
    deal: shortHash(dealKey),
    keys: Object.keys(root).slice(0, 40),
  };
}

// Contact details for the Meta CRM event. Never logged.
export function pipelineContact(body: unknown): PipelineContact {
  const root = asRecord(body);
  const contact = asRecord(root.contact);
  const custom = asRecord(root.customData);
  const opportunity = asRecord(root.opportunity);
  const sources = [custom, contact, root];
  return {
    email: pick(sources, ["email", "contact_email"]),
    phone: pick(sources, ["phone", "contact_phone"]),
    firstName: pick(sources, ["first_name", "firstName"]),
    lastName: pick(sources, ["last_name", "lastName"]),
    dealKey: pick([custom, opportunity, root], ["opportunity_id", "opportunityId", "id", "contact_id", "contactId"]),
  };
}

export function ghlPipelineEventHandler(req: Request, res: Response) {
  const secret = process.env.GHL_PIPELINE_WEBHOOK_SECRET;
  if (!secret) {
    res.status(404).json({ ok: false });
    return;
  }
  if (!keyMatches(req.query.key, secret)) {
    res.status(401).json({ ok: false });
    return;
  }

  const event = summarizePipelineEvent(req.body);
  console.log(
    `[Pipeline] stage="${event.stage}" pipeline="${event.pipeline}" status="${event.status}" value=${event.value} source="${event.source}" deal=${event.deal || "none"}`
  );
  if (event.stage === "unknown") {
    // Helps map GHL's payload shape the first time; field names only, no values.
    console.log(`[Pipeline] unrecognized payload keys: ${event.keys.join(",")}`);
  }
  res.json({ ok: true });

  const metaEvent = event.pipeline && !/ad leads/i.test(event.pipeline)
    ? null
    : pipelineEventName(event.stage, event.status);
  if (metaEvent) {
    sendMetaPipelineEvent(metaEvent, pipelineContact(req.body), event.value)
      .then(result =>
        console.log(
          `[Pipeline] Meta ${metaEvent} ${result.sent ? "sent" : `not sent (${result.reason})`} deal=${event.deal || "none"}`
        )
      )
      .catch(error => console.warn(`[Pipeline] Meta ${metaEvent} failed: ${String(error).slice(0, 200)}`));
  }
}
