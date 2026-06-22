import Plotly from "plotly.js-dist-min";
import type { ChartConfig, Table } from "../../shared/types.ts";
import { tableToCsv } from "../lib/parse-client.ts";

interface Props {
  table: Table;
  config: ChartConfig;
}

function plotDiv(): HTMLElement | null {
  return document.querySelector<HTMLElement>(".plot");
}

function download(name: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export function ExportBar({ table, config }: Props) {
  const base = config.title?.trim() || "plot";

  async function image(format: "png" | "svg") {
    const gd = plotDiv();
    if (!gd) return;
    await Plotly.downloadImage(gd, {
      format,
      filename: base,
      width: gd.clientWidth || 1000,
      height: gd.clientHeight || 600,
    });
  }

  async function copyPng() {
    const gd = plotDiv();
    if (!gd) return;
    const dataUrl = await Plotly.toImage(gd, {
      format: "png",
      width: gd.clientWidth || 1000,
      height: gd.clientHeight || 600,
    });
    const blob = await (await fetch(dataUrl)).blob();
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    } catch {
      // Clipboard image write unsupported (e.g. non-HTTPS) — fall back to download.
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `${base}.png`;
      a.click();
    }
  }

  return (
    <div className="toolbar">
      <span className="muted">
        {table.rows.length} rows · {table.columns.length} cols
        {table.meta?.parser ? ` · ${table.meta.parser}` : ""}
      </span>
      <span className="spacer" />
      <button className="secondary" onClick={() => image("png")}>
        PNG
      </button>
      <button className="secondary" onClick={() => image("svg")}>
        SVG
      </button>
      <button className="secondary" onClick={copyPng}>
        Copy image
      </button>
      <button
        className="secondary"
        onClick={() => download(`${base}.csv`, tableToCsv(table), "text/csv")}
      >
        Export CSV
      </button>
    </div>
  );
}
