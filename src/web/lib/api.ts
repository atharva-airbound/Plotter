import type {
  Chart,
  ChartInput,
  ChartSummary,
  ChartUpdate,
  Dataset,
  DatasetInput,
  DatasetSummary,
  DatasetUpdate,
  Draft,
  Table,
} from "../../shared/types.ts";

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? `${res.status} ${res.statusText}`);
  }
  return res.json() as Promise<T>;
}

async function noContent(res: Response): Promise<void> {
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? `${res.status} ${res.statusText}`);
  }
}

const jsonInit = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
});

export const api = {
  // --- Parsing ---
  parseText(text: string): Promise<Table> {
    return fetch("/api/parse", jsonInit("POST", { text })).then((r) => json<Table>(r));
  },
  upload(file: File): Promise<Table> {
    const form = new FormData();
    form.append("file", file);
    return fetch("/api/upload", { method: "POST", body: form }).then((r) => json<Table>(r));
  },

  // --- Datasets ---
  listDatasets(): Promise<DatasetSummary[]> {
    return fetch("/api/datasets").then((r) => json<DatasetSummary[]>(r));
  },
  getDataset(id: number): Promise<Dataset> {
    return fetch(`/api/datasets/${id}`).then((r) => json<Dataset>(r));
  },
  createDataset(input: DatasetInput): Promise<Dataset> {
    return fetch("/api/datasets", jsonInit("POST", input)).then((r) => json<Dataset>(r));
  },
  updateDataset(id: number, patch: DatasetUpdate): Promise<Dataset> {
    return fetch(`/api/datasets/${id}`, jsonInit("PUT", patch)).then((r) => json<Dataset>(r));
  },
  deleteDataset(id: number): Promise<void> {
    return fetch(`/api/datasets/${id}`, { method: "DELETE" }).then(noContent);
  },

  // --- Charts ---
  listCharts(datasetId: number): Promise<ChartSummary[]> {
    return fetch(`/api/datasets/${datasetId}/charts`).then((r) => json<ChartSummary[]>(r));
  },
  getChart(id: number): Promise<Chart> {
    return fetch(`/api/charts/${id}`).then((r) => json<Chart>(r));
  },
  createChart(datasetId: number, input: ChartInput): Promise<Chart> {
    return fetch(`/api/datasets/${datasetId}/charts`, jsonInit("POST", input)).then((r) =>
      json<Chart>(r),
    );
  },
  updateChart(id: number, patch: ChartUpdate): Promise<Chart> {
    return fetch(`/api/charts/${id}`, jsonInit("PUT", patch)).then((r) => json<Chart>(r));
  },
  deleteChart(id: number): Promise<void> {
    return fetch(`/api/charts/${id}`, { method: "DELETE" }).then(noContent);
  },

  // --- Draft (auto-save) ---
  getDraft(): Promise<Draft> {
    return fetch("/api/draft").then((r) => json<Draft>(r));
  },
  saveDraft(draft: Draft): Promise<void> {
    return fetch("/api/draft", jsonInit("PUT", draft)).then(noContent);
  },
};
