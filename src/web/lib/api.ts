import type {
  Session,
  SessionInput,
  SessionSummary,
  Table,
} from "../../shared/types.ts";

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? `${res.status} ${res.statusText}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  parseText(text: string): Promise<Table> {
    return fetch("/api/parse", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text }),
    }).then((r) => json<Table>(r));
  },

  upload(file: File): Promise<Table> {
    const form = new FormData();
    form.append("file", file);
    return fetch("/api/upload", { method: "POST", body: form }).then((r) =>
      json<Table>(r),
    );
  },

  listSessions(): Promise<SessionSummary[]> {
    return fetch("/api/sessions").then((r) => json<SessionSummary[]>(r));
  },

  getSession(id: number): Promise<Session> {
    return fetch(`/api/sessions/${id}`).then((r) => json<Session>(r));
  },

  createSession(input: SessionInput): Promise<Session> {
    return fetch("/api/sessions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(input),
    }).then((r) => json<Session>(r));
  },

  deleteSession(id: number): Promise<void> {
    return fetch(`/api/sessions/${id}`, { method: "DELETE" }).then((r) => {
      if (!r.ok) throw new Error(`${r.status} ${r.statusText}`);
    });
  },
};
