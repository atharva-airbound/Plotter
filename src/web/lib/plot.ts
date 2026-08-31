import type { ChartConfig, Table } from "../../shared/types.ts";

// Minimal structural types; plotly.js typing is broad so we keep these loose.
type Trace = Record<string, unknown>;
type Layout = Record<string, unknown>;

function column(table: Table, name: string | null): unknown[] {
  if (!name) return [];
  return table.rows.map((r) => r[name]);
}

function groupRows(table: Table, by: string): Map<string, Record<string, unknown>[]> {
  const groups = new Map<string, Record<string, unknown>[]>();
  for (const row of table.rows) {
    const key = String(row[by] ?? "—");
    (groups.get(key) ?? groups.set(key, []).get(key)!).push(row);
  }
  return groups;
}

const MODE: Record<string, string | undefined> = {
  scatter: "markers",
  line: "lines+markers",
};

function baseTrace(kind: ChartConfig["kind"]): Trace {
  switch (kind) {
    case "scatter":
    case "line":
      return { type: "scatter", mode: MODE[kind] };
    case "bar":
      return { type: "bar" };
    case "histogram":
      return { type: "histogram" };
    case "box":
      return { type: "box" };
  }
}

/** Build Plotly `data` traces and `layout` from a table + config. */
export function buildPlot(table: Table, config: ChartConfig): {
  data: Trace[];
  layout: Layout;
} {
  const { kind, x, yCols, groupBy } = config;
  const data: Trace[] = [];

  const makeSeries = (
    rows: Record<string, unknown>[],
    namePrefix: string,
  ): void => {
    const view: Table = { columns: table.columns, rows };
    if (kind === "histogram") {
      const vars = yCols.length ? yCols : x ? [x] : [];
      for (const v of vars) {
        data.push({
          ...baseTrace(kind),
          x: column(view, v),
          name: namePrefix ? `${namePrefix} · ${v}` : v,
        });
      }
      return;
    }
    if (kind === "box") {
      const vars = yCols.length ? yCols : x ? [x] : [];
      for (const v of vars) {
        data.push({
          ...baseTrace(kind),
          y: column(view, v),
          name: namePrefix ? `${namePrefix} · ${v}` : v,
        });
      }
      return;
    }
    // scatter / line / bar. With no X column, omit x so Plotly auto-indexes
    // the points (passing an empty array would render nothing).
    const xs = x ? column(view, x) : null;
    for (const y of yCols) {
      const single = yCols.length === 1;
      data.push({
        ...baseTrace(kind),
        ...(xs ? { x: xs } : {}),
        y: column(view, y),
        name: namePrefix ? (single ? namePrefix : `${namePrefix} · ${y}`) : y,
      });
    }
  };

  if (groupBy && kind !== "histogram") {
    for (const [key, rows] of groupRows(table, groupBy)) makeSeries(rows, key);
  } else {
    makeSeries(table.rows, "");
  }

  const layout: Layout = {
    title: config.title || undefined,
    margin: { l: 56, r: 16, t: config.title ? 40 : 16, b: 48 },
    paper_bgcolor: "rgba(0,0,0,0)",
    plot_bgcolor: "rgba(0,0,0,0)",
    font: { color: "#1b1f27" },
    xaxis: {
      title: { text: config.xLabel || x || "", standoff: 8 },
      type: config.xLog ? "log" : undefined,
      gridcolor: "#e2e6ec",
      // Grow the margin to fit long tick labels instead of clipping them.
      automargin: true,
    },
    yaxis: {
      title: { text: config.yLabel || yCols.join(", "), standoff: 8 },
      type: config.yLog ? "log" : undefined,
      gridcolor: "#e2e6ec",
      automargin: true,
    },
    legend: { orientation: "h" },
    barmode: kind === "bar" ? "group" : undefined,
    showlegend: data.length > 1,
  };

  return { data, layout };
}
