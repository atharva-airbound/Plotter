import * as XLSX from "xlsx";
import type { Table } from "../../shared/types.ts";
import { extOf, type Parser } from "./types.ts";

const EXCEL_EXTS = new Set(["xlsx", "xls", "xlsm", "ods"]);

/** Excel/ODS spreadsheets via SheetJS. Reads the first worksheet. */
export const xlsxParser: Parser = {
  name: "xlsx",

  canParse(input) {
    if (EXCEL_EXTS.has(extOf(input.filename))) return true;
    const mime = input.mime ?? "";
    return mime.includes("spreadsheet") || mime.includes("excel");
  },

  parse(input): Table {
    if (!input.bytes) {
      throw new Error("xlsx parser requires binary input");
    }
    const wb = XLSX.read(input.bytes, { type: "array" });
    const sheetName = wb.SheetNames[0];
    if (!sheetName) {
      return { columns: [], rows: [], meta: { parser: "xlsx", rowCount: 0 } };
    }
    const sheet = wb.Sheets[sheetName]!;
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
      defval: null,
    });
    const columns = rows.length ? Object.keys(rows[0]!) : [];

    return {
      columns,
      rows,
      meta: {
        source: input.filename ? `upload:${input.filename}` : "upload",
        parser: "xlsx",
        rowCount: rows.length,
        warnings:
          wb.SheetNames.length > 1
            ? [`workbook has ${wb.SheetNames.length} sheets; using "${sheetName}"`]
            : undefined,
      },
    };
  },
};
