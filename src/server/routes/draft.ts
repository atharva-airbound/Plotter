import { Hono } from "hono";
import type { Draft } from "../../shared/types.ts";
import { getDraft, saveDraft } from "../db.ts";

export const draftRoute = new Hono();

// GET /api/draft -> the last auto-saved working state.
draftRoute.get("/", (c) => c.json(getDraft()));

// PUT /api/draft -> persist the working state (debounced by the client).
draftRoute.put("/", async (c) => {
  const body = (await c.req.json().catch(() => null)) as Partial<Draft> | null;
  if (!body || typeof body !== "object") {
    return c.json({ error: "Invalid draft." }, 400);
  }
  const draft: Draft = {
    table: body.table ?? null,
    config: body.config ?? null,
    datasetId: body.datasetId ?? null,
    chartId: body.chartId ?? null,
  };
  saveDraft(draft);
  return c.body(null, 204);
});
