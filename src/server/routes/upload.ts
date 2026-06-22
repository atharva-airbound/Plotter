import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { Hono } from "hono";
import { MAX_UPLOAD_BYTES, UPLOADS_DIR } from "../env.ts";
import { parseInput } from "../parsers/registry.ts";

export const uploadRoute = new Hono();

// POST /api/upload  (multipart/form-data, field "file")  -> Table
uploadRoute.post("/", async (c) => {
  let form: FormData;
  try {
    form = await c.req.formData();
  } catch {
    return c.json({ error: "Expected multipart/form-data." }, 400);
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return c.json({ error: "Missing `file` field." }, 400);
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return c.json({ error: `File exceeds ${MAX_UPLOAD_BYTES} bytes.` }, 413);
  }

  const bytes = new Uint8Array(await file.arrayBuffer());

  // Persist the raw upload for provenance / future re-parsing.
  const safeName = file.name.replace(/[^\w.\-]+/g, "_");
  const stored = join(UPLOADS_DIR, `${randomUUID()}-${safeName}`);
  await Bun.write(stored, bytes);

  try {
    const table = await parseInput({
      filename: file.name,
      mime: file.type,
      bytes,
    });
    return c.json(table);
  } catch (err) {
    return c.json({ error: (err as Error).message }, 422);
  }
});
