import { createExpressMiddleware } from "@trpc/server/adapters/express";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { ghlPipelineEventHandler } from "./ghlPipelineEvents";
import { chamberOutreachUnsubscribeHandler } from "./outreachUnsubscribe";
import { appRouter } from "./routers";
import { guidesAdminRoutes } from "./guidesRoutes";
import { startWelcomeScheduler } from "./guidesScheduler";
import type { TrpcContext } from "./_core/context";

const app = express();
const port = Number(process.env.PORT || 3100);
const host = process.env.HOST || "127.0.0.1";
const staticRoot =
  process.env.STATIC_ROOT || path.resolve(process.cwd(), "dist", "public");

app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "jeristotle-productions" });
});

// Phones that fail to show the site report the error here so it shows up in the
// Render logs (the only way to see errors that happen on a real visitor's phone).
app.post("/api/client-error", (req, res) => {
  const b = (req.body ?? {}) as Record<string, unknown>;
  const s = (v: unknown, n: number) => String(v ?? "").slice(0, n);
  console.warn(
    "[client-error]",
    JSON.stringify({
      kind: s(b.kind, 40),
      url: s(b.url, 300),
      message: s(b.message, 500),
      source: s(b.source, 300),
      stack: s(b.stack, 1500),
      ua: s(req.headers["user-agent"], 300),
    })
  );
  res.status(204).end();
});

app.post("/api/ghl/pipeline-event", ghlPipelineEventHandler);

guidesAdminRoutes(app);

app.get("/unsubscribe/:token", chamberOutreachUnsubscribeHandler);
app.post("/unsubscribe/:token", chamberOutreachUnsubscribeHandler);

app.use(
  "/api/trpc",
  createExpressMiddleware({
    router: appRouter,
    createContext: ({ req, res }): TrpcContext => ({ req, res, user: null }),
  })
);

if (!fs.existsSync(staticRoot)) {
  throw new Error(`Static site not found at ${staticRoot}`);
}

app.use(
  express.static(staticRoot, {
    maxAge: 0,
    etag: true,
    setHeaders: (res, filePath) => {
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
      // Client preview pages (3D walkthroughs) are opened by link only: keep them
      // out of search engines, and let browsers reuse their pictures so the
      // building turns smoothly.
      const isPreview = filePath.includes(`${path.sep}preview${path.sep}`);
      if (isPreview) res.setHeader("X-Robots-Tag", "noindex, nofollow");
      if (filePath.endsWith(".html")) {
        res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
      } else if (isPreview) {
        res.setHeader("Cache-Control", "public, max-age=86400");
      } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
        // Vite puts a content hash in every /assets/ file name, so a file never
        // changes once published and can be cached for a year.
        res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      }
    },
  })
);

// A code file from an older version of the site (after an update) must answer
// 404, not the HTML page: browsers that get HTML for a script show a blank
// page, while a 404 lets the reload-once script in index.html recover.
app.use("/assets", (_req, res) => {
  res.status(404).type("text/plain").send("Not found");
});

// A missing file (anything with an extension, like an image) answers 404.
// Sending the HTML page in its place let phones cache a page as an "image",
// which then failed to show even after the real file was published.
app.get(/\.[a-z0-9]{2,5}$/i, (_req, res) => {
  res.status(404).type("text/plain").send("Not found");
});

app.get("*", (_req, res) => {
  res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
  res.sendFile(path.join(staticRoot, "index.html"));
});

app.listen(port, host, () => {
  console.log(`Jeristotle self-hosted service ready on ${host}:${port}`);
  startWelcomeScheduler();
});
