import Plotly from "plotly.js-dist-min";
import { useEffect, useRef } from "react";
import type { ChartConfig, Table } from "../../shared/types.ts";
import { buildPlot } from "../lib/plot.ts";

interface Props {
  table: Table;
  config: ChartConfig;
}

/**
 * Thin imperative wrapper around plotly.js-dist-min. Uses Plotly.react to
 * efficiently diff/update the plot, and resizes with its container.
 */
export function PlotlyChart({ table, config }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const { data, layout } = buildPlot(table, config);
    Plotly.react(el, data, layout, {
      responsive: true,
      displaylogo: false,
      toImageButtonOptions: { format: "png", filename: config.title || "plot" },
    });
  }, [table, config]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new ResizeObserver(() => Plotly.Plots.resize(el));
    obs.observe(el);
    return () => {
      obs.disconnect();
      Plotly.purge(el);
    };
  }, []);

  return <div ref={ref} className="plot" />;
}
