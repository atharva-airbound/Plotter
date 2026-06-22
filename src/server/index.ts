import { join, normalize } from "node:path";
import { Hono } from "hono";
import { logger } from "hono/logger";
import { HOST, IS_DEV, PORT, WEB_DIST, ensureDirs } from "./env.ts";
import { listParsers } from "./parsers/registry.ts";
import { chartsRoute } from "./routes/charts.ts";
import { datasetsRoute } from "./routes/datasets.ts";
import { draftRoute } from "./routes/draft.ts";
import { parseRoute } from "./routes/parse.ts";
import { uploadRoute } from "./routes/upload.ts";

ensureDirs();

const app = new Hono();
app.use("*", logger());

const api = new Hono();
api.get("/health", (c) => c.json({ ok: true, parsers: listParsers() }));
api.route("/parse", parseRoute);
api.route("/upload", uploadRoute);
api.route("/datasets", datasetsRoute);
api.route("/charts", chartsRoute);
api.route("/draft", draftRoute);
app.route("/api", api);

// Serve the built web app (production). In dev, Vite serves the frontend and
// proxies /api here, so this fallback is only hit in production.
app.get("*", async (c) => {
  const pathname = decodeURIComponent(new URL(c.req.url).pathname);
  const rel = normalize(pathname).replace(/^(\.\.[\\/])+/, "");

  let file = Bun.file(join(WEB_DIST, rel));
  if (pathname === "/" || !(await file.exists())) {
    file = Bun.file(join(WEB_DIST, "index.html")); // SPA fallback
  }
  if (!(await file.exists())) {
    return c.text(
      "Web app is not built yet. Run `bun run build`, then restart.",
      503,
    );
  }
  return new Response(file);
});

const server = Bun.serve({
  port: PORT,
  hostname: HOST,
  fetch: app.fetch,
  idleTimeout: 60,
});

console.log(
  `Plotter server listening on http://${server.hostname}:${server.port}` +
    (IS_DEV ? "  (dev: open http://localhost:5173)" : ""),
);
