// Types shared between the Bun server and the React web app.

/** A parsed tabular dataset. Rows are keyed by column name. */
export interface Table {
  columns: string[];
  rows: Record<string, unknown>[];
  meta?: {
    /** Source description, e.g. "pasted", "upload:data.csv". */
    source?: string;
    /** Parser that produced this table, e.g. "delimited", "xlsx". */
    parser?: string;
    /** Total rows parsed before any truncation. */
    rowCount?: number;
    /** Non-fatal parse warnings. */
    warnings?: string[];
  };
}

export type ChartKind = "scatter" | "line" | "bar" | "histogram" | "box";

/** A fully described chart, independent of the underlying data. */
export interface ChartConfig {
  kind: ChartKind;
  /** Column used for the X axis (ignored by histogram, which uses yCols). */
  x: string | null;
  /** One or more columns for the Y axis (multi-series). */
  yCols: string[];
  /** Optional column to group/colour series by. */
  groupBy: string | null;
  title: string;
  xLabel: string;
  yLabel: string;
  xLog: boolean;
  yLog: boolean;
}

/** A saved dataset: the table data, stored once and reusable by many charts. */
export interface Dataset {
  id: number;
  name: string;
  createdAt: string;
  updatedAt: string;
  rowCount: number;
  table: Table;
}

/** Dataset list item (without the heavy table payload). */
export interface DatasetSummary {
  id: number;
  name: string;
  createdAt: string;
  updatedAt: string;
  rowCount: number;
}

/** A saved chart: a plot config attached to a dataset. */
export interface Chart {
  id: number;
  datasetId: number;
  name: string;
  createdAt: string;
  updatedAt: string;
  config: ChartConfig;
}

export interface ChartSummary {
  id: number;
  datasetId: number;
  name: string;
  createdAt: string;
  updatedAt: string;
}

/** Create payloads (server fills in ids/timestamps). */
export interface DatasetInput {
  name: string;
  table: Table;
}
export interface ChartInput {
  name: string;
  config: ChartConfig;
}

/** Partial update payloads. */
export interface DatasetUpdate {
  name?: string;
  table?: Table;
}
export interface ChartUpdate {
  name?: string;
  config?: ChartConfig;
}

/**
 * The live working state, auto-saved so a refresh/restart doesn't lose it.
 * `datasetId` / `chartId` track what (if anything) is loaded, enabling
 * in-place "update" instead of always creating duplicates.
 */
export interface Draft {
  table: Table | null;
  config: ChartConfig | null;
  datasetId: number | null;
  chartId: number | null;
}

export function defaultConfig(columns: string[]): ChartConfig {
  const [first, second] = columns;
  return {
    kind: "scatter",
    x: first ?? null,
    yCols: second ? [second] : [],
    groupBy: null,
    title: "",
    xLabel: "",
    yLabel: "",
    xLog: false,
    yLog: false,
  };
}
