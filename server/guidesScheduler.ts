// Sends the five-step welcome emails when they come due. Runs inside the web
// service every 10 minutes. Marketing emails need a postal address in the
// footer (CAN-SPAM), so nothing is sent until GUIDES_POSTAL_ADDRESS is set.
import { WELCOME_COUNT, postalAddress, sendWelcome } from "./guidesEmail";
import { dueWelcomeSubscribers, markWelcomeSent } from "./guidesStore";

const EVERY_MS = 10 * 60_000;
const MAX_PER_RUN = 40;
let running = false;
let warned = false;

export async function runWelcomeSequenceOnce(): Promise<number> {
  if (running) return 0;
  if (!postalAddress()) {
    if (!warned) console.warn("[Guides] GUIDES_POSTAL_ADDRESS not set; welcome emails are on hold.");
    warned = true;
    return 0;
  }
  running = true;
  let sent = 0;
  try {
    const due = (await dueWelcomeSubscribers()).slice(0, MAX_PER_RUN);
    for (const sub of due) {
      const step = sub.step + 1;
      if (step > WELCOME_COUNT) continue;
      try {
        const result = await sendWelcome(sub, step);
        if (result.sent) {
          await markWelcomeSent(sub.email, step);
          sent++;
        }
      } catch (error) {
        console.warn(`[Guides] welcome ${step} failed for a subscriber`, error);
      }
    }
  } finally {
    running = false;
  }
  if (sent) console.log(`[Guides] sent ${sent} welcome email(s)`);
  return sent;
}

export function startWelcomeScheduler() {
  setTimeout(() => void runWelcomeSequenceOnce(), 30_000);
  setInterval(() => void runWelcomeSequenceOnce(), EVERY_MS);
}
