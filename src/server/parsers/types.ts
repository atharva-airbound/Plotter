import type { Table } from "../../shared/types.ts";

/** Raw input handed to a parser. Either `text` (pasted/CSV) or `bytes` (upload). */
export interface ParseInput {
  filename?: string;
  mime?: string;
  text?: string;
  bytes?: Uint8Array;
}

export interface Parser {
  /** Stable identifier, recorded in Table.meta.parser. */
  readonly name: string;
  /** Whether this parser claims the given input. */
  canParse(input: ParseInput): boolean;
  parse(input: ParseInput): Table | Promise<Table>;
}

export function extOf(filename?: string): string {
  if (!filename) return "";
  const dot = filename.lastIndexOf(".");
  return dot === -1 ? "" : filename.slice(dot + 1).toLowerCase();
}
