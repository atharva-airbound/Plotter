import { Hono } from "hono";
import type {
  ChartInput,
  DatasetInput,
  DatasetUpdate,
} from "../../shared/types.ts";
import {
  createChart,
  createDataset,
  deleteDataset,
  getDataset,
  listCharts,
  listDatasets,
  updateDataset,
} from "../db.ts";

export const datasetsRoute = new Hono();

function parseId(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function hasTable(v: unknown): boolean {
  if (!v || typeof v !== "object") return false;
  const t = v as Record<string, unknown>;
  return Array.isArray(t.columns) && Array.isArray(t.rows);
}

datasetsRoute.get("/", (c) => c.json(listDatasets()));

datasetsRoute.post("/", async (c) => {
  const body = (await c.req.json().catch(() => null)) as Partial<DatasetInput> | null;
  if (!body || typeof body.name !== "string" || !body.name.trim() || !hasTable(body.table)) {
    return c.json({ error: "Expected { name, table }." }, 400);
  }
  return c.json(createDataset(body as DatasetInput), 201);
});

datasetsRoute.get("/:id", (c) => {
  const id = parseId(c.req.param("id"));
  if (id === null) return c.json({ error: "Invalid id." }, 400);
  const ds = getDataset(id);
  return ds ? c.json(ds) : c.json({ error: "Not found." }, 404);
});

datasetsRoute.put("/:id", async (c) => {
  const id = parseId(c.req.param("id"));
  if (id === null) return c.json({ error: "Invalid id." }, 400);
  const body = (await c.req.json().catch(() => null)) as DatasetUpdate | null;
  if (!body || (body.name === undefined && body.table === undefined)) {
    return c.json({ error: "Provide `name` and/or `table`." }, 400);
  }
  if (body.table !== undefined && !hasTable(body.table)) {
    return c.json({ error: "Invalid table." }, 400);
  }
  const updated = updateDataset(id, body);
  return updated ? c.json(updated) : c.json({ error: "Not found." }, 404);
});

datasetsRoute.delete("/:id", (c) => {
  const id = parseId(c.req.param("id"));
  if (id === null) return c.json({ error: "Invalid id." }, 400);
  return deleteDataset(id) ? c.body(null, 204) : c.json({ error: "Not found." }, 404);
});

// --- Charts nested under a dataset -----------------------------------------

datasetsRoute.get("/:id/charts", (c) => {
  const id = parseId(c.req.param("id"));
  if (id === null) return c.json({ error: "Invalid id." }, 400);
  if (!getDataset(id)) return c.json({ error: "Not found." }, 404);
  return c.json(listCharts(id));
});

datasetsRoute.post("/:id/charts", async (c) => {
  const id = parseId(c.req.param("id"));
  if (id === null) return c.json({ error: "Invalid id." }, 400);
  const body = (await c.req.json().catch(() => null)) as Partial<ChartInput> | null;
  if (!body || typeof body.name !== "string" || !body.name.trim() || !body.config) {
    return c.json({ error: "Expected { name, config }." }, 400);
  }
  const chart = createChart(id, body as ChartInput);
  return chart ? c.json(chart, 201) : c.json({ error: "Dataset not found." }, 404);
});
