import { useRef, useState } from "react";
import type { Table } from "../../shared/types.ts";
import { api } from "../lib/api.ts";
import { parseTextClient } from "../lib/parse-client.ts";

interface Props {
  onData: (table: Table) => void;
  onError: (msg: string | null) => void;
}

export function DataInput({ onData, onError }: Props) {
  const [text, setText] = useState("");
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function plotPasted() {
    onError(null);
    try {
      const table = parseTextClient(text);
      if (!table.columns.length) {
        onError("Could not detect any columns. Include a header row.");
        return;
      }
      onData(table);
    } catch (err) {
      onError((err as Error).message);
    }
  }

  async function handleFile(file: File) {
    onError(null);
    setBusy(true);
    try {
      const table = await api.upload(file);
      if (!table.columns.length) {
        onError("File parsed but no columns were found.");
        return;
      }
      onData(table);
    } catch (err) {
      onError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card">
      <h2>Data</h2>

      <div className="field">
        <label htmlFor="paste">Paste CSV / TSV</label>
        <textarea
          id="paste"
          value={text}
          placeholder={"x,y\n1,2\n2,5\n3,4"}
          onChange={(e) => setText(e.target.value)}
        />
      </div>
      <button onClick={plotPasted} disabled={!text.trim()}>
        Plot pasted data
      </button>

      <div
        className={`dropzone ${dragging ? "drag" : ""}`}
        style={{ marginTop: 12 }}
        onClick={() => fileRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const file = e.dataTransfer.files[0];
          if (file) void handleFile(file);
        }}
      >
        {busy ? "Parsing…" : "Drop a CSV / TSV / Excel file, or click to choose"}
        <input
          ref={fileRef}
          type="file"
          accept=".csv,.tsv,.txt,.xlsx,.xls,.ods"
          style={{ display: "none" }}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleFile(file);
            e.target.value = "";
          }}
        />
      </div>
    </div>
  );
}
