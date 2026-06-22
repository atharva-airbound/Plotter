import { useState } from "react";
import type { ChartConfig, Session, Table } from "../shared/types.ts";
import { defaultConfig } from "../shared/types.ts";
import { ChartConfigPanel } from "./components/ChartConfigPanel.tsx";
import { DataInput } from "./components/DataInput.tsx";
import { ExportBar } from "./components/ExportBar.tsx";
import { PlotlyChart } from "./components/PlotlyChart.tsx";
import { SessionsPanel } from "./components/SessionsPanel.tsx";

export function App() {
  const [table, setTable] = useState<Table | null>(null);
  const [config, setConfig] = useState<ChartConfig | null>(null);
  const [error, setError] = useState<string | null>(null);

  function onData(t: Table) {
    setTable(t);
    setConfig(defaultConfig(t.columns));
  }

  function onLoadSession(s: Session) {
    setTable(s.table);
    setConfig(s.config);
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
        <SessionsPanel
          table={table}
          config={config}
          onLoad={onLoadSession}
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
