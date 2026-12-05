// Plain Express routes for the guide funnel: unsubscribe (page + one-click),
// and private stats / CSV export guarded by GUIDES_ADMIN_TOKEN.
import type { Express, Request, Response } from "express";
import { timingSafeEqual } from "node:crypto";
import { exportSubscribers, guideStats, unsubscribeByToken } from "./guidesStore";

const page = (title: string, body: string) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title></head>
<body style="margin:0;background:#050505;color:#fff;font-family:Arial,Helvetica,sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center;padding:24px;">
<div style="max-width:460px;text-align:center;"><div style="width:48px;height:6px;background:#ffb627;margin:0 auto 22px;"></div>${body}
<p style="margin-top:28px;"><a href="/" style="color:#ffb627;">jeristotleproductions.com</a></p></div></body></html>`;

function adminOk(req: Request) {
  const expected = process.env.GUIDES_ADMIN_TOKEN;
  const given = String(req.query.token || req.get("x-admin-token") || "");
  if (!expected || !given) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(given);
  return a.length === b.length && timingSafeEqual(a, b);
}

const csvCell = (v: unknown) => `"${String(v ?? "").replaceAll('"', '""')}"`;

export function guidesAdminRoutes(app: Express) {
  const unsubscribe = async (req: Request, res: Response) => {
    const token = String(req.params.token || "");
    const sub = /^[a-f0-9]{36}$/.test(token) ? await unsubscribeByToken(token) : null;
    if (req.method === "POST") {
      res.status(sub ? 200 : 404).json({ ok: Boolean(sub) });
      return;
    }
    res.setHeader("Cache-Control", "no-store");
    res
      .status(sub ? 200 : 404)
      .send(
        page(
          "Unsubscribed",
          sub
            ? `<h1 style="font-size:28px;margin:0 0 12px;">You're unsubscribed.</h1><p style="color:#bbb;line-height:1.6;">You won't get any more marketing emails from Jeristotle Productions. If that was a mistake, just download any free guide again and you'll be back on the list.</p>`
            : `<h1 style="font-size:28px;margin:0 0 12px;">Link not found.</h1><p style="color:#bbb;line-height:1.6;">Reply to any of our emails with "unsubscribe" and we'll take you off the list.</p>`
        )
      );
  };
  app.get("/guides/unsubscribe/:token", unsubscribe);
  app.post("/guides/unsubscribe/:token", unsubscribe);

  app.get("/api/guides/stats", async (req, res) => {
    if (!adminOk(req)) {
      res.status(404).end();
      return;
    }
    res.setHeader("Cache-Control", "no-store");
    res.json(await guideStats());
  });

  app.get("/api/guides/subscribers.csv", async (req, res) => {
    if (!adminOk(req)) {
      res.status(404).end();
      return;
    }
    const rows = await exportSubscribers();
    const header = ["email", "first_name", "guides", "first_source", "first_campaign", "list", "welcome_step", "signed_up", "unsubscribed"];
    const lines = rows.map(s =>
      [s.email, s.firstName, s.guides.join(" "), s.firstSource, s.firstCampaign, s.list, s.step, s.createdAt, s.unsubscribedAt || ""]
        .map(csvCell)
        .join(",")
    );
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", "attachment; filename=guide-subscribers.csv");
    res.setHeader("Cache-Control", "no-store");
    res.send([header.join(","), ...lines].join("\n"));
  });
}
