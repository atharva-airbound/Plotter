import { useEffect, useState } from "react";
import type {
  ChartConfig,
  Session,
  SessionSummary,
  Table,
} from "../../shared/types.ts";
import { api } from "../lib/api.ts";

interface Props {
  table: Table | null;
  config: ChartConfig | null;
  onLoad: (session: Session) => void;
  onError: (msg: string | null) => void;
}

export function SessionsPanel({ table, config, onLoad, onError }: Props) {
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [name, setName] = useState("");

  async function refresh() {
    try {
      setSessions(await api.listSessions());
    } catch (err) {
      onError((err as Error).message);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  async function save() {
    if (!table || !config) return;
    onError(null);
    try {
      await api.createSession({ name: name.trim() || "Untitled", table, config });
      setName("");
      await refresh();
    } catch (err) {
      onError((err as Error).message);
    }
  }

  async function load(id: number) {
    onError(null);
    try {
      onLoad(await api.getSession(id));
    } catch (err) {
      onError((err as Error).message);
    }
  }

  async function remove(id: number) {
    onError(null);
    try {
      await api.deleteSession(id);
      await refresh();
    } catch (err) {
      onError((err as Error).message);
    }
  }

  return (
    <div className="card">
      <h2>Sessions</h2>
      <div className="row" style={{ marginBottom: 10 }}>
        <input
          type="text"
          placeholder="Session name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button onClick={save} disabled={!table} style={{ flex: "0 0 auto" }}>
          Save
        </button>
      </div>

      {sessions.length === 0 ? (
        <p className="muted" style={{ margin: 0 }}>
          No saved sessions yet.
        </p>
      ) : (
        <ul className="session-list">
          {sessions.map((s) => (
            <li key={s.id} className="session-item">
              <span className="name" onClick={() => load(s.id)} title="Load">
                {s.name}
                <br />
                <span className="meta">
                  {s.rowCount} rows · {new Date(s.updatedAt).toLocaleString()}
                </span>
              </span>
              <button className="danger" onClick={() => remove(s.id)}>
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
