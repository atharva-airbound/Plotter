import Papa from "papaparse";
import type { Table } from "../../shared/types.ts";

/**
 * Parse pasted text in the browser for an instant preview, mirroring the
 * server's delimited parser. Authoritative parsing of uploads still happens
 * server-side via /api/upload.
 */
export function parseTextClient(text: string): Table {
  const trimmed = text.trim();
  const result = Papa.parse<Record<string, unknown>>(trimmed, {
    header: true,
    dynamicTyping: true,
    skipEmptyLines: "greedy",
    delimiter: "",
    transformHeader: (h) => h.trim(),
  });
  const columns = (result.meta.fields ?? []).filter((c) => c.length > 0);
  const rows = result.data.filter((r) => r && Object.keys(r).length > 0);
  return {
    columns,
    rows,
    meta: { source: "pasted", parser: "delimited", rowCount: rows.length },
  };
}

/** Serialise a Table back to CSV text for export. */
export function tableToCsv(table: Table): string {
  return Papa.unparse(
    { fields: table.columns, data: table.rows.map((r) => table.columns.map((c) => r[c])) },
  );
}
