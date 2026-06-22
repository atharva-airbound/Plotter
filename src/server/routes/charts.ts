import { Hono } from "hono";
import type { ChartUpdate } from "../../shared/types.ts";
import { deleteChart, getChart, updateChart } from "../db.ts";

export const chartsRoute = new Hono();

function parseId(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

chartsRoute.get("/:id", (c) => {
  const id = parseId(c.req.param("id"));
  if (id === null) return c.json({ error: "Invalid id." }, 400);
  const chart = getChart(id);
  return chart ? c.json(chart) : c.json({ error: "Not found." }, 404);
});

chartsRoute.put("/:id", async (c) => {
  const id = parseId(c.req.param("id"));
  if (id === null) return c.json({ error: "Invalid id." }, 400);
  const body = (await c.req.json().catch(() => null)) as ChartUpdate | null;
  if (!body || (body.name === undefined && body.config === undefined)) {
    return c.json({ error: "Provide `name` and/or `config`." }, 400);
  }
  const updated = updateChart(id, body);
  return updated ? c.json(updated) : c.json({ error: "Not found." }, 404);
});

chartsRoute.delete("/:id", (c) => {
  const id = parseId(c.req.param("id"));
  if (id === null) return c.json({ error: "Invalid id." }, 400);
  return deleteChart(id) ? c.body(null, 204) : c.json({ error: "Not found." }, 404);
});
