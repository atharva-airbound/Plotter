import Papa from "papaparse";
import type { Table } from "../../shared/types.ts";
import { extOf, type ParseInput, type Parser } from "./types.ts";

const TEXT_EXTS = new Set(["csv", "tsv", "txt", "tab", "psv", ""]);

function inputText(input: ParseInput): string {
  if (typeof input.text === "string") return input.text;
  if (input.bytes) return new TextDecoder().decode(input.bytes);
  return "";
}

/** CSV/TSV/anything delimited. Mirrors the reference's pandas sep=None auto-detect. */
export const delimitedParser: Parser = {
  name: "delimited",

  canParse(input) {
    const ext = extOf(input.filename);
    if (input.filename) return TEXT_EXTS.has(ext);
    return inputText(input).trim().length > 0;
  },

  parse(input): Table {
    const text = inputText(input).trim();
    const result = Papa.parse<Record<string, unknown>>(text, {
      header: true,
      dynamicTyping: true,
      skipEmptyLines: "greedy",
      delimiter: "", // empty string => Papa auto-detects the delimiter
      transformHeader: (h) => h.trim(),
    });

    const columns = (result.meta.fields ?? []).filter((c) => c.length > 0);
    const rows = result.data.filter(
      (r) => r && Object.keys(r).length > 0,
    );
    const warnings = result.errors.slice(0, 5).map((e) => `row ${e.row}: ${e.message}`);

    return {
      columns,
      rows,
      meta: {
        source: input.filename ? `upload:${input.filename}` : "pasted",
        parser: "delimited",
        rowCount: rows.length,
        warnings: warnings.length ? warnings : undefined,
      },
    };
  },
};
