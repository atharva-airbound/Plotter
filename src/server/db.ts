import { Database } from "bun:sqlite";
import type {
  Chart,
  ChartConfig,
  ChartInput,
  ChartSummary,
  ChartUpdate,
  Dataset,
  DatasetInput,
  DatasetSummary,
  DatasetUpdate,
  Draft,
  Table,
} from "../shared/types.ts";
import { DB_PATH, ensureDirs } from "./env.ts";

ensureDirs();

const db = new Database(DB_PATH, { create: true });
db.exec("PRAGMA journal_mode = WAL;");
db.exec("PRAGMA foreign_keys = ON;");

db.exec(`
  CREATE TABLE IF NOT EXISTS datasets (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    row_count  INTEGER NOT NULL DEFAULT 0,
    data_json  TEXT NOT NULL
  );
`);
db.exec(`
  CREATE TABLE IF NOT EXISTS charts (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    dataset_id  INTEGER NOT NULL REFERENCES datasets(id) ON DELETE CASCADE,
    name        TEXT NOT NULL,
    created_at  TEXT NOT NULL,
    updated_at  TEXT NOT NULL,
    config_json TEXT NOT NULL
  );
`);
db.exec(`
  CREATE TABLE IF NOT EXISTS draft (
    id          INTEGER PRIMARY KEY CHECK (id = 1),
    table_json  TEXT,
    config_json TEXT,
    dataset_id  INTEGER,
    chart_id    INTEGER,
    updated_at  TEXT
  );
`);

migrateLegacySessions();

const now = () => new Date().toISOString();

// --- Datasets ---------------------------------------------------------------

interface DatasetRow {
  id: number;
  name: string;
  created_at: string;
  updated_at: string;
  row_count: number;
  data_json: string;
}

function toDataset(r: DatasetRow): Dataset {
  return {
    id: r.id,
    name: r.name,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    rowCount: r.row_count,
    table: JSON.parse(r.data_json) as Table,
  };
}

export function listDatasets(): DatasetSummary[] {
  return db
    .query<Omit<DatasetRow, "data_json">, []>(
      "SELECT id, name, created_at, updated_at, row_count FROM datasets ORDER BY updated_at DESC",
    )
    .all()
    .map((r) => ({
      id: r.id,
      name: r.name,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
      rowCount: r.row_count,
    }));
}

export function getDataset(id: number): Dataset | null {
  const row = db
    .query<DatasetRow, [number]>("SELECT * FROM datasets WHERE id = ?")
    .get(id);
  return row ? toDataset(row) : null;
}

export function createDataset(input: DatasetInput): Dataset {
  const ts = now();
  const { lastInsertRowid } = db
    .query(
      `INSERT INTO datasets (name, created_at, updated_at, row_count, data_json)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(input.name, ts, ts, input.table.rows.length, JSON.stringify(input.table));
  return getDataset(Number(lastInsertRowid))!;
}

export function updateDataset(id: number, patch: DatasetUpdate): Dataset | null {
  const existing = getDataset(id);
  if (!existing) return null;
  const name = patch.name ?? existing.name;
  const table = patch.table ?? existing.table;
  db.query(
    `UPDATE datasets SET name = ?, updated_at = ?, row_count = ?, data_json = ? WHERE id = ?`,
  ).run(name, now(), table.rows.length, JSON.stringify(table), id);
  return getDataset(id);
}

export function deleteDataset(id: number): boolean {
  // ON DELETE CASCADE removes attached charts.
  return db.query("DELETE FROM datasets WHERE id = ?").run(id).changes > 0;
}

// --- Charts -----------------------------------------------------------------

interface ChartRow {
  id: number;
  dataset_id: number;
  name: string;
  created_at: string;
  updated_at: string;
  config_json: string;
}

function toChart(r: ChartRow): Chart {
  return {
    id: r.id,
    datasetId: r.dataset_id,
    name: r.name,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    config: JSON.parse(r.config_json) as ChartConfig,
  };
}

export function listCharts(datasetId: number): ChartSummary[] {
  return db
    .query<Omit<ChartRow, "config_json">, [number]>(
      "SELECT id, dataset_id, name, created_at, updated_at FROM charts WHERE dataset_id = ? ORDER BY updated_at DESC",
    )
    .all(datasetId)
    .map((r) => ({
      id: r.id,
      datasetId: r.dataset_id,
      name: r.name,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
}

export function getChart(id: number): Chart | null {
  const row = db
    .query<ChartRow, [number]>("SELECT * FROM charts WHERE id = ?")
    .get(id);
  return row ? toChart(row) : null;
}

export function createChart(datasetId: number, input: ChartInput): Chart | null {
  if (!getDataset(datasetId)) return null;
  const ts = now();
  const { lastInsertRowid } = db
    .query(
      `INSERT INTO charts (dataset_id, name, created_at, updated_at, config_json)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(datasetId, input.name, ts, ts, JSON.stringify(input.config));
  return getChart(Number(lastInsertRowid));
}

export function updateChart(id: number, patch: ChartUpdate): Chart | null {
  const existing = getChart(id);
  if (!existing) return null;
  const name = patch.name ?? existing.name;
  const config = patch.config ?? existing.config;
  db.query(
    `UPDATE charts SET name = ?, updated_at = ?, config_json = ? WHERE id = ?`,
  ).run(name, now(), JSON.stringify(config), id);
  return getChart(id);
}

export function deleteChart(id: number): boolean {
  return db.query("DELETE FROM charts WHERE id = ?").run(id).changes > 0;
}

// --- Draft (singleton working state) ---------------------------------------

interface DraftRow {
  table_json: string | null;
  config_json: string | null;
  dataset_id: number | null;
  chart_id: number | null;
}

export function getDraft(): Draft {
  const row = db
    .query<DraftRow, []>("SELECT * FROM draft WHERE id = 1")
    .get();
  return {
    table: row?.table_json ? (JSON.parse(row.table_json) as Table) : null,
    config: row?.config_json ? (JSON.parse(row.config_json) as ChartConfig) : null,
    datasetId: row?.dataset_id ?? null,
    chartId: row?.chart_id ?? null,
  };
}

export function saveDraft(draft: Draft): void {
  db.query(
    `INSERT INTO draft (id, table_json, config_json, dataset_id, chart_id, updated_at)
     VALUES (1, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       table_json = excluded.table_json,
       config_json = excluded.config_json,
       dataset_id = excluded.dataset_id,
       chart_id = excluded.chart_id,
       updated_at = excluded.updated_at`,
  ).run(
    draft.table ? JSON.stringify(draft.table) : null,
    draft.config ? JSON.stringify(draft.config) : null,
    draft.datasetId,
    draft.chartId,
    now(),
  );
}

// --- Migration --------------------------------------------------------------

/**
 * Old versions stored a flat `sessions(table, config)` table. Migrate each old
 * session into one dataset + one attached chart, then drop the old table.
 */
function migrateLegacySessions(): void {
  const legacy = db
    .query<{ name: string }, []>(
      "SELECT name FROM sqlite_master WHERE type='table' AND name='sessions'",
    )
    .get();
  if (!legacy) return;

  interface OldRow {
    name: string;
    created_at: string;
    updated_at: string;
    data_json: string;
    config_json: string;
  }
  const rows = db
    .query<OldRow, []>(
      "SELECT name, created_at, updated_at, data_json, config_json FROM sessions",
    )
    .all();

  const tx = db.transaction(() => {
    for (const r of rows) {
      const table = JSON.parse(r.data_json) as Table;
      const { lastInsertRowid } = db
        .query(
          `INSERT INTO datasets (name, created_at, updated_at, row_count, data_json)
           VALUES (?, ?, ?, ?, ?)`,
        )
        .run(r.name, r.created_at, r.updated_at, table.rows.length, r.data_json);
      db.query(
        `INSERT INTO charts (dataset_id, name, created_at, updated_at, config_json)
         VALUES (?, ?, ?, ?, ?)`,
      ).run(Number(lastInsertRowid), r.name, r.created_at, r.updated_at, r.config_json);
    }
    db.exec("DROP TABLE sessions");
  });
  tx();
  console.log(`Migrated ${rows.length} legacy session(s) to datasets + charts.`);
}
