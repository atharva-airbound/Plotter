import { Hono } from "hono";
import { parseInput } from "../parsers/registry.ts";

export const parseRoute = new Hono();

// POST /api/parse  { text: string }  -> Table
parseRoute.post("/", async (c) => {
  const body = await c.req.json().catch(() => null);
  const text = body?.text;
  if (typeof text !== "string" || text.trim().length === 0) {
    return c.json({ error: "Body must include non-empty `text`." }, 400);
  }
  try {
    const table = await parseInput({ text });
    return c.json(table);
  } catch (err) {
    return c.json({ error: (err as Error).message }, 422);
  }
});
