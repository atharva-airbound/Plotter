import { useEffect, useRef, useState } from "react";
import type { ChartConfig, Table } from "../shared/types.ts";
import { defaultConfig } from "../shared/types.ts";
import { ChartConfigPanel } from "./components/ChartConfigPanel.tsx";
import { DataInput } from "./components/DataInput.tsx";
import { ExportBar } from "./components/ExportBar.tsx";
import { LibraryPanel } from "./components/LibraryPanel.tsx";
import { PlotlyChart } from "./components/PlotlyChart.tsx";
import { api } from "./lib/api.ts";

/** Fields the Library panel can apply to the working state. */
export interface ApplyArgs {
  table?: Table;
  config?: ChartConfig;
  datasetId?: number | null;
  chartId?: number | null;
}

export function App() {
  const [table, setTable] = useState<Table | null>(null);
  const [config, setConfig] = useState<ChartConfig | null>(null);
  // What the working state is currently linked to (for in-place updates).
  const [datasetId, setDatasetId] = useState<number | null>(null);
  const [chartId, setChartId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  // Restore the last auto-saved working state on first load.
  useEffect(() => {
    let cancelled = false;
    api
      .getDraft()
      .then((draft) => {
        if (cancelled) return;
        if (draft.table) {
          setTable(draft.table);
          setConfig(draft.config ?? defaultConfig(draft.table.columns));
          setDatasetId(draft.datasetId);
          setChartId(draft.chartId);
        }
      })
      .catch(() => {})
      .finally(() => !cancelled && setHydrated(true));
    return () => {
      cancelled = true;
    };
  }, []);

  // Debounced auto-save of the working state.
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!hydrated || !table) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      void api.saveDraft({ table, config, datasetId, chartId }).catch(() => {});
    }, 600);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [table, config, datasetId, chartId, hydrated]);

  // New pasted/uploaded data => fresh, unsaved working state.
  function onData(t: Table) {
    setTable(t);
    setConfig(defaultConfig(t.columns));
    setDatasetId(null);
    setChartId(null);
    setError(null);
  }

  // Library applies a loaded dataset/chart, or relinks ids after a save.
  function onApply(args: ApplyArgs) {
    if (args.table !== undefined) setTable(args.table);
    if (args.config !== undefined) setConfig(args.config);
    if (args.datasetId !== undefined) setDatasetId(args.datasetId);
    if (args.chartId !== undefined) setChartId(args.chartId);
    setError(null);
  }

  const canPlot = table && config && (config.yCols.length > 0 || config.x);

  return (
    <div className="app">
      <header className="app-header">
        <h1>📈 Plotter</h1>
        <span className="tag">paste or upload data → plot</span>
        <span className="spacer" />
        {table?.meta?.warnings?.length ? (
          <span className="warn">{table.meta.warnings[0]}</span>
        ) : null}
      </header>

      <aside className="sidebar">
        <DataInput onData={onData} onError={setError} />
        {table && config && (
          <ChartConfigPanel
            columns={table.columns}
            config={config}
            onChange={setConfig}
          />
        )}
        <LibraryPanel
          table={table}
          config={config}
          datasetId={datasetId}
          chartId={chartId}
          onApply={onApply}
          onError={setError}
        />
      </aside>

      <main className="main">
        {error && <div className="error">⚠ {error}</div>}
        {table && config && <ExportBar table={table} config={config} />}
        <div className="chart-wrap">
          {canPlot && table && config ? (
            <PlotlyChart table={table} config={config} />
          ) : (
            <div className="empty">
              {table
                ? "Pick an X and at least one Y column to plot."
                : "Paste or upload data to get started."}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
