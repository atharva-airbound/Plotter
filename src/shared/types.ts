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

export interface Session {
  id: number;
  name: string;
  createdAt: string;
  updatedAt: string;
  table: Table;
  config: ChartConfig;
}

/** Payload to create or update a session (no server-managed fields). */
export interface SessionInput {
  name: string;
  table: Table;
  config: ChartConfig;
}

/** Summary returned by the list endpoint (without the heavy table payload). */
export interface SessionSummary {
  id: number;
  name: string;
  createdAt: string;
  updatedAt: string;
  rowCount: number;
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
