import type { ChartConfig, ChartKind } from "../../shared/types.ts";

interface Props {
  columns: string[];
  config: ChartConfig;
  onChange: (next: ChartConfig) => void;
}

const KINDS: ChartKind[] = ["scatter", "line", "bar", "histogram", "box"];

export function ChartConfigPanel({ columns, config, onChange }: Props) {
  const set = <K extends keyof ChartConfig>(key: K, value: ChartConfig[K]) =>
    onChange({ ...config, [key]: value });

  const multiYValue = config.yCols;
  const usesX = config.kind !== "histogram" && config.kind !== "box";

  return (
    <div className="card">
      <h2>Chart</h2>

      <div className="field">
        <label htmlFor="kind">Type</label>
        <select
          id="kind"
          value={config.kind}
          onChange={(e) => set("kind", e.target.value as ChartKind)}
        >
          {KINDS.map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </select>
      </div>

      {usesX && (
        <div className="field">
          <label htmlFor="x">X axis</label>
          <select
            id="x"
            value={config.x ?? ""}
            onChange={(e) => set("x", e.target.value || null)}
          >
            <option value="">(none)</option>
            {columns.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="field">
        <label htmlFor="y">
          {config.kind === "histogram" || config.kind === "box"
            ? "Value(s)"
            : "Y axis (multi-select)"}
        </label>
        <select
          id="y"
          multiple
          value={multiYValue}
          onChange={(e) =>
            set(
              "yCols",
              Array.from(e.target.selectedOptions, (o) => o.value),
            )
          }
        >
          {columns.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="group">Group / colour by</label>
        <select
          id="group"
          value={config.groupBy ?? ""}
          onChange={(e) => set("groupBy", e.target.value || null)}
          disabled={config.kind === "histogram"}
        >
          <option value="">(none)</option>
          {columns.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="title">Title</label>
        <input
          id="title"
          type="text"
          value={config.title}
          onChange={(e) => set("title", e.target.value)}
        />
      </div>

      <div className="row">
        <div className="field">
          <label htmlFor="xlabel">X label</label>
          <input
            id="xlabel"
            type="text"
            value={config.xLabel}
            onChange={(e) => set("xLabel", e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="ylabel">Y label</label>
          <input
            id="ylabel"
            type="text"
            value={config.yLabel}
            onChange={(e) => set("yLabel", e.target.value)}
          />
        </div>
      </div>

      <div className="row">
        <div className="checkbox">
          <input
            id="xlog"
            type="checkbox"
            checked={config.xLog}
            onChange={(e) => set("xLog", e.target.checked)}
          />
          <label htmlFor="xlog">Log X</label>
        </div>
        <div className="checkbox">
          <input
            id="ylog"
            type="checkbox"
            checked={config.yLog}
            onChange={(e) => set("yLog", e.target.checked)}
          />
          <label htmlFor="ylog">Log Y</label>
        </div>
      </div>
    </div>
  );
}
