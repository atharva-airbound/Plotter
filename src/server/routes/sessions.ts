import { Hono } from "hono";
import type { SessionInput } from "../../shared/types.ts";
import {
  createSession,
  deleteSession,
  getSession,
  listSessions,
  updateSession,
} from "../db.ts";

export const sessionsRoute = new Hono();

function validate(body: unknown): SessionInput | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  if (typeof b.name !== "string" || b.name.trim().length === 0) return null;
  if (!b.table || typeof b.table !== "object") return null;
  if (!b.config || typeof b.config !== "object") return null;
  const table = b.table as Record<string, unknown>;
  if (!Array.isArray(table.columns) || !Array.isArray(table.rows)) return null;
  return b as unknown as SessionInput;
}

function parseId(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

sessionsRoute.get("/", (c) => c.json(listSessions()));

sessionsRoute.get("/:id", (c) => {
  const id = parseId(c.req.param("id"));
  if (id === null) return c.json({ error: "Invalid id." }, 400);
  const session = getSession(id);
  return session ? c.json(session) : c.json({ error: "Not found." }, 404);
});

sessionsRoute.post("/", async (c) => {
  const input = validate(await c.req.json().catch(() => null));
  if (!input) return c.json({ error: "Invalid session payload." }, 400);
  return c.json(createSession(input), 201);
});

sessionsRoute.put("/:id", async (c) => {
  const id = parseId(c.req.param("id"));
  if (id === null) return c.json({ error: "Invalid id." }, 400);
  const input = validate(await c.req.json().catch(() => null));
  if (!input) return c.json({ error: "Invalid session payload." }, 400);
  const updated = updateSession(id, input);
  return updated ? c.json(updated) : c.json({ error: "Not found." }, 404);
});

sessionsRoute.delete("/:id", (c) => {
  const id = parseId(c.req.param("id"));
  if (id === null) return c.json({ error: "Invalid id." }, 400);
  return deleteSession(id)
    ? c.body(null, 204)
    : c.json({ error: "Not found." }, 404);
});
