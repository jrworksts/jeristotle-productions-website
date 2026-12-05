// Guide subscribers and page views, kept on the Render disk
// (SELF_HOSTED_DATA_DIR). One JSON file for subscribers (rewritten atomically),
// one append-only JSONL file for page views and signups (for stats).
import { randomBytes } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

export type GuideSubscriber = {
  email: string; // lowercased, the key
  firstName: string;
  guides: string[]; // slugs, in the order they signed up
  firstSource: string; // utm_source of the first signup
  firstCampaign: string; // utm_campaign (usually the comment keyword)
  token: string; // unsubscribe token
  createdAt: string;
  // Welcome sequence: step = emails already sent (0 to 5). Then "long-term".
  list: "welcome" | "long-term";
  step: number;
  nextAt: string | null;
  unsubscribedAt: string | null;
};

type Store = Record<string, GuideSubscriber>;

function dataDir() {
  return process.env.SELF_HOSTED_DATA_DIR || path.resolve(process.cwd(), ".data");
}
const subscribersFile = () => path.join(dataDir(), "guide-subscribers.json");
const eventsFile = () => path.join(dataDir(), "guide-events.jsonl");

// Serialize every read-modify-write so two signups can't clobber each other.
let chain: Promise<unknown> = Promise.resolve();
function locked<T>(fn: () => Promise<T>): Promise<T> {
  const run = chain.then(fn, fn);
  chain = run.catch(() => undefined);
  return run;
}

async function readStore(): Promise<Store> {
  try {
    return JSON.parse(await fs.readFile(subscribersFile(), "utf8")) as Store;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return {};
    throw error;
  }
}

async function writeStore(store: Store) {
  await fs.mkdir(dataDir(), { recursive: true, mode: 0o750 });
  const tmp = `${subscribersFile()}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(store), { encoding: "utf8", mode: 0o600 });
  await fs.rename(tmp, subscribersFile());
}

export async function logGuideEvent(event: Record<string, unknown>) {
  await fs.mkdir(dataDir(), { recursive: true, mode: 0o750 });
  await fs.appendFile(
    eventsFile(),
    `${JSON.stringify({ at: new Date().toISOString(), ...event })}\n`,
    { encoding: "utf8", mode: 0o600 }
  );
}

// First welcome email goes out the next day; the rest every 2 days.
export const WELCOME_DELAYS_HOURS = [24, 48, 48, 48, 48];

export async function upsertSubscriber(input: {
  email: string;
  firstName: string;
  guide: string;
  source: string;
  campaign: string;
}): Promise<{ subscriber: GuideSubscriber; isNew: boolean }> {
  return locked(async () => {
    const store = await readStore();
    const key = input.email.trim().toLowerCase();
    const now = new Date();
    const existing = store[key];
    if (existing) {
      if (!existing.guides.includes(input.guide)) existing.guides.push(input.guide);
      if (input.firstName) existing.firstName = input.firstName;
      // Signing up again after unsubscribing counts as opting back in,
      // but they don't restart the welcome sequence.
      if (existing.unsubscribedAt) {
        existing.unsubscribedAt = null;
        existing.list = "long-term";
        existing.nextAt = null;
      }
      await writeStore(store);
      return { subscriber: existing, isNew: false };
    }
    const subscriber: GuideSubscriber = {
      email: key,
      firstName: input.firstName,
      guides: [input.guide],
      firstSource: input.source,
      firstCampaign: input.campaign,
      token: randomBytes(18).toString("hex"),
      createdAt: now.toISOString(),
      list: "welcome",
      step: 0,
      nextAt: new Date(now.getTime() + WELCOME_DELAYS_HOURS[0] * 3600_000).toISOString(),
      unsubscribedAt: null,
    };
    store[key] = subscriber;
    await writeStore(store);
    return { subscriber, isNew: true };
  });
}

export async function unsubscribeByToken(token: string): Promise<GuideSubscriber | null> {
  return locked(async () => {
    const store = await readStore();
    const sub = Object.values(store).find(s => s.token === token);
    if (!sub) return null;
    if (!sub.unsubscribedAt) {
      sub.unsubscribedAt = new Date().toISOString();
      sub.nextAt = null;
      await writeStore(store);
    }
    return sub;
  });
}

export async function dueWelcomeSubscribers(now = new Date()): Promise<GuideSubscriber[]> {
  const store = await readStore();
  return Object.values(store).filter(
    s =>
      !s.unsubscribedAt &&
      s.list === "welcome" &&
      s.step < WELCOME_DELAYS_HOURS.length &&
      s.nextAt !== null &&
      new Date(s.nextAt).getTime() <= now.getTime()
  );
}

// Called after a welcome email was sent: advance the step and schedule the next.
export async function markWelcomeSent(email: string, sentStep: number) {
  return locked(async () => {
    const store = await readStore();
    const sub = store[email];
    if (!sub || sub.step !== sentStep - 1) return;
    sub.step = sentStep;
    if (sentStep >= WELCOME_DELAYS_HOURS.length) {
      sub.list = "long-term";
      sub.nextAt = null;
    } else {
      sub.nextAt = new Date(Date.now() + WELCOME_DELAYS_HOURS[sentStep] * 3600_000).toISOString();
    }
    await writeStore(store);
  });
}

export async function guideStats() {
  const store = await readStore();
  const subs = Object.values(store);
  let lines: string[] = [];
  try {
    lines = (await fs.readFile(eventsFile(), "utf8")).split("\n").filter(Boolean);
  } catch {
    lines = [];
  }
  const byGuide: Record<string, { views: number; signups: number; conversion: string }> = {};
  const bySource: Record<string, { views: number; signups: number }> = {};
  for (const line of lines) {
    let e: { type?: string; guide?: string; source?: string; campaign?: string };
    try {
      e = JSON.parse(line);
    } catch {
      continue;
    }
    const g = (byGuide[e.guide || "?"] ||= { views: 0, signups: 0, conversion: "" });
    const sKey = `${e.source || "direct"} / ${e.campaign || "-"}`;
    const s = (bySource[sKey] ||= { views: 0, signups: 0 });
    if (e.type === "view") {
      g.views++;
      s.views++;
    } else if (e.type === "signup") {
      g.signups++;
      s.signups++;
    }
  }
  for (const g of Object.values(byGuide)) {
    g.conversion = g.views ? `${Math.round((g.signups / g.views) * 100)}%` : "-";
  }
  return {
    subscribers: subs.length,
    active: subs.filter(s => !s.unsubscribedAt).length,
    inWelcomeSequence: subs.filter(s => !s.unsubscribedAt && s.list === "welcome").length,
    longTerm: subs.filter(s => !s.unsubscribedAt && s.list === "long-term").length,
    unsubscribed: subs.filter(s => s.unsubscribedAt).length,
    byGuide,
    bySource,
  };
}

export async function exportSubscribers(): Promise<GuideSubscriber[]> {
  return Object.values(await readStore());
}
