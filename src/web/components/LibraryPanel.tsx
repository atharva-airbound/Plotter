import { useEffect, useState } from "react";
import type {
  ChartConfig,
  ChartSummary,
  DatasetSummary,
  Table,
} from "../../shared/types.ts";
import { defaultConfig } from "../../shared/types.ts";
import type { ApplyArgs } from "../App.tsx";
import { api } from "../lib/api.ts";

interface Props {
  table: Table | null;
  config: ChartConfig | null;
  datasetId: number | null;
  chartId: number | null;
  onApply: (args: ApplyArgs) => void;
  onError: (msg: string | null) => void;
}

function suggestName(table: Table | null): string {
  const src = table?.meta?.source;
  if (!src) return "Dataset";
  if (src.startsWith("upload:")) return src.slice("upload:".length);
  if (src === "pasted") return "Pasted data";
  return src;
}

export function LibraryPanel({
  table,
  config,
  datasetId,
  chartId,
  onApply,
  onError,
}: Props) {
  const [datasets, setDatasets] = useState<DatasetSummary[]>([]);
  const [charts, setCharts] = useState<ChartSummary[]>([]);
  const [dsName, setDsName] = useState("");
  const [chartName, setChartName] = useState("");

  const loadedDataset = datasets.find((d) => d.id === datasetId) ?? null;
  const loadedChart = charts.find((c) => c.id === chartId) ?? null;

  async function refreshDatasets() {
    try {
      setDatasets(await api.listDatasets());
    } catch (err) {
      onError((err as Error).message);
    }
  }

  useEffect(() => {
    void refreshDatasets();
  }, []);

  // Load the charts attached to whichever dataset is currently loaded.
  useEffect(() => {
    if (datasetId === null) {
      setCharts([]);
      return;
    }
    let cancelled = false;
    api
      .listCharts(datasetId)
      .then((cs) => !cancelled && setCharts(cs))
      .catch((err) => onError((err as Error).message));
    return () => {
      cancelled = true;
    };
  }, [datasetId]);

  const wrap = (fn: () => Promise<void>) => () => {
    onError(null);
    fn().catch((err) => onError((err as Error).message));
  };

  // --- Dataset actions ---
  const saveDatasetAsNew = wrap(async () => {
    if (!table) return;
    const name = dsName.trim() || suggestName(table);
    const ds = await api.createDataset({ name, table });
    setDsName("");
    onApply({ datasetId: ds.id, chartId: null });
    await refreshDatasets();
  });

  const updateDatasetData = wrap(async () => {
    if (!table || datasetId === null) return;
    await api.updateDataset(datasetId, { table });
    await refreshDatasets();
  });

  const renameDataset = (id: number, current: string) =>
    wrap(async () => {
      const name = window.prompt("Rename dataset", current)?.trim();
      if (!name) return;
      await api.updateDataset(id, { name });
      await refreshDatasets();
    })();

  const deleteDataset = (id: number) =>
    wrap(async () => {
      if (!window.confirm("Delete this dataset and all its charts?")) return;
      await api.deleteDataset(id);
      if (id === datasetId) onApply({ datasetId: null, chartId: null });
      await refreshDatasets();
    })();

  const loadDataset = (id: number) =>
    wrap(async () => {
      const ds = await api.getDataset(id);
      onApply({
        table: ds.table,
        config: defaultConfig(ds.table.columns),
        datasetId: ds.id,
        chartId: null,
      });
    })();

  // --- Chart actions ---
  const saveChartAsNew = wrap(async () => {
    if (!config || datasetId === null) return;
    const name = chartName.trim() || `Chart ${charts.length + 1}`;
    const chart = await api.createChart(datasetId, { name, config });
    setChartName("");
    onApply({ chartId: chart.id });
    setCharts(await api.listCharts(datasetId));
  });

  const updateChartConfig = wrap(async () => {
    if (!config || chartId === null || datasetId === null) return;
    await api.updateChart(chartId, { config });
    setCharts(await api.listCharts(datasetId));
  });

  const renameChart = (id: number, current: string) =>
    wrap(async () => {
      const name = window.prompt("Rename chart", current)?.trim();
      if (!name || datasetId === null) return;
      await api.updateChart(id, { name });
      setCharts(await api.listCharts(datasetId));
    })();

  const deleteChart = (id: number) =>
    wrap(async () => {
      await api.deleteChart(id);
      if (id === chartId) onApply({ chartId: null });
      if (datasetId !== null) setCharts(await api.listCharts(datasetId));
    })();

  const loadChart = (id: number) =>
    wrap(async () => {
      const chart = await api.getChart(id);
      const args: ApplyArgs = {
        config: chart.config,
        datasetId: chart.datasetId,
        chartId: chart.id,
      };
      if (chart.datasetId !== datasetId) {
        const ds = await api.getDataset(chart.datasetId);
        args.table = ds.table;
      }
      onApply(args);
    })();

  return (
    <div className="card">
      <h2>Library</h2>

      <div className="row" style={{ marginBottom: 6 }}>
        <input
          type="text"
          placeholder={table ? suggestName(table) : "Dataset name"}
          value={dsName}
          disabled={!table}
          onChange={(e) => setDsName(e.target.value)}
        />
        <button onClick={saveDatasetAsNew} disabled={!table} style={{ flex: "0 0 auto" }}>
          Save as new
        </button>
      </div>
      {loadedDataset && (
        <button
          className="secondary"
          style={{ width: "100%", marginBottom: 8 }}
          onClick={updateDatasetData}
        >
          Overwrite “{loadedDataset.name}” with current data
        </button>
      )}

      <h3 className="lib-heading">Datasets</h3>
      {datasets.length === 0 ? (
        <p className="muted" style={{ margin: "0 0 4px" }}>
          No saved datasets yet.
        </p>
      ) : (
        <ul className="session-list">
          {datasets.map((d) => (
            <li
              key={d.id}
              className={`session-item${d.id === datasetId ? " active" : ""}`}
            >
              <span className="name" onClick={() => loadDataset(d.id)} title="Load">
                {d.name}
                <br />
                <span className="meta">{d.rowCount} rows</span>
              </span>
              <button className="icon" onClick={() => renameDataset(d.id, d.name)} title="Rename">
                ✎
              </button>
              <button className="danger" onClick={() => deleteDataset(d.id)} title="Delete">
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}

      <hr className="lib-sep" />

      <h3 className="lib-heading">
        Charts {loadedDataset ? `· ${loadedDataset.name}` : ""}
      </h3>
      {datasetId === null ? (
        <p className="muted" style={{ margin: 0 }}>
          Save or load a dataset to attach charts to it.
        </p>
      ) : (
        <>
          <div className="row" style={{ marginBottom: 6 }}>
            <input
              type="text"
              placeholder="Chart name"
              value={chartName}
              disabled={!config}
              onChange={(e) => setChartName(e.target.value)}
            />
            <button onClick={saveChartAsNew} disabled={!config} style={{ flex: "0 0 auto" }}>
              Save
            </button>
          </div>
          {loadedChart && (
            <button
              className="secondary"
              style={{ width: "100%", marginBottom: 8 }}
              onClick={updateChartConfig}
            >
              Update “{loadedChart.name}”
            </button>
          )}
          {charts.length === 0 ? (
            <p className="muted" style={{ margin: 0 }}>
              No charts saved for this dataset yet.
            </p>
          ) : (
            <ul className="session-list">
              {charts.map((ch) => (
                <li
                  key={ch.id}
                  className={`session-item${ch.id === chartId ? " active" : ""}`}
                >
                  <span className="name" onClick={() => loadChart(ch.id)} title="Load">
                    {ch.name}
                  </span>
                  <button className="icon" onClick={() => renameChart(ch.id, ch.name)} title="Rename">
                    ✎
                  </button>
                  <button className="danger" onClick={() => deleteChart(ch.id)} title="Delete">
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
