import type { Table } from "../../shared/types.ts";
import { delimitedParser } from "./delimited.ts";
import type { ParseInput, Parser } from "./types.ts";
import { xlsxParser } from "./xlsx.ts";

/**
 * Ordered list of available parsers. Future sources (e.g. an ArduPilot
 * dataflash parser for .bin/.log) only need to be appended here.
 * More specific parsers should come before the generic delimited fallback.
 */
const parsers: Parser[] = [xlsxParser, delimitedParser];

export function pickParser(input: ParseInput): Parser | null {
  return parsers.find((p) => p.canParse(input)) ?? null;
}

export async function parseInput(input: ParseInput): Promise<Table> {
  const parser = pickParser(input);
  if (!parser) {
    throw new Error("No parser could handle this input");
  }
  return parser.parse(input);
}

export function listParsers(): string[] {
  return parsers.map((p) => p.name);
}
