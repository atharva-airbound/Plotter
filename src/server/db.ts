import { Database } from "bun:sqlite";
import type {
  ChartConfig,
  Session,
  SessionInput,
  SessionSummary,
  Table,
} from "../shared/types.ts";
import { DB_PATH, ensureDirs } from "./env.ts";

ensureDirs();

const db = new Database(DB_PATH, { create: true });
db.exec("PRAGMA journal_mode = WAL;");
db.exec(`
  CREATE TABLE IF NOT EXISTS sessions (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT NOT NULL,
    created_at  TEXT NOT NULL,
    updated_at  TEXT NOT NULL,
    row_count   INTEGER NOT NULL DEFAULT 0,
    data_json   TEXT NOT NULL,
    config_json TEXT NOT NULL
  );
`);

interface Row {
  id: number;
  name: string;
  created_at: string;
  updated_at: string;
  row_count: number;
  data_json: string;
  config_json: string;
}

function rowToSession(r: Row): Session {
  return {
    id: r.id,
    name: r.name,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    table: JSON.parse(r.data_json) as Table,
    config: JSON.parse(r.config_json) as ChartConfig,
  };
}

export function listSessions(): SessionSummary[] {
  const rows = db
    .query<Omit<Row, "data_json" | "config_json">, []>(
      "SELECT id, name, created_at, updated_at, row_count FROM sessions ORDER BY updated_at DESC",
    )
    .all();
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    rowCount: r.row_count,
  }));
}

export function getSession(id: number): Session | null {
  const row = db.query<Row, [number]>("SELECT * FROM sessions WHERE id = ?").get(id);
  return row ? rowToSession(row) : null;
}

export function createSession(input: SessionInput): Session {
  const now = new Date().toISOString();
  const rowCount = input.table.rows.length;
  const { lastInsertRowid } = db
    .query(
      `INSERT INTO sessions (name, created_at, updated_at, row_count, data_json, config_json)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .run(
      input.name,
      now,
      now,
      rowCount,
      JSON.stringify(input.table),
      JSON.stringify(input.config),
    );
  return getSession(Number(lastInsertRowid))!;
}

export function updateSession(id: number, input: SessionInput): Session | null {
  const now = new Date().toISOString();
  const rowCount = input.table.rows.length;
  const { changes } = db
    .query(
      `UPDATE sessions
         SET name = ?, updated_at = ?, row_count = ?, data_json = ?, config_json = ?
       WHERE id = ?`,
    )
    .run(
      input.name,
      now,
      rowCount,
      JSON.stringify(input.table),
      JSON.stringify(input.config),
      id,
    );
  return changes ? getSession(id) : null;
}

export function deleteSession(id: number): boolean {
  const { changes } = db.query("DELETE FROM sessions WHERE id = ?").run(id);
  return changes > 0;
}
