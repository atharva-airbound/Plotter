import { mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
/** Project root = two levels up from src/server. */
export const ROOT = resolve(here, "..", "..");

export const PORT = Number(process.env.PORT ?? 5005);
export const HOST = process.env.HOST ?? "127.0.0.1";

export const DATA_DIR = process.env.DATA_DIR
  ? resolve(process.env.DATA_DIR)
  : join(ROOT, "data");
export const UPLOADS_DIR = join(DATA_DIR, "uploads");
export const DB_PATH = join(DATA_DIR, "plotter.sqlite");

/** Built web assets served in production. */
export const WEB_DIST = join(ROOT, "dist", "web");

export const IS_DEV = process.env.NODE_ENV === "development";

/** Max upload size (bytes). Default 50 MB. */
export const MAX_UPLOAD_BYTES = Number(process.env.MAX_UPLOAD_BYTES ?? 50 * 1024 * 1024);

export function ensureDirs(): void {
  for (const dir of [DATA_DIR, UPLOADS_DIR]) {
    mkdirSync(dir, { recursive: true });
  }
}
