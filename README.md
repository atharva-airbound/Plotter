# Plotter

A local data-plotting server. Paste CSV/TSV or upload a file, pick a chart type
and columns, and get an interactive [Plotly](https://plotly.com/javascript/)
chart. Built with **Bun + TypeScript**, a **Hono** API, and a **React + Vite**
frontend. Designed to run continuously as a Windows service so it's always one
browser tab away.

This is a grown-up replacement for the original 14-line Streamlit script.

## Features

- Paste CSV/TSV (delimiter auto-detected) or upload `.csv` / `.tsv` / `.xlsx` /
  `.ods` files.
- Chart types: scatter, line, bar, histogram, box.
- Multi-series Y, group/colour-by a column, titles, axis labels, log scales.
- Export PNG/SVG, copy the chart image, and export the cleaned data as CSV.
- Save and reload named sessions (data + chart config) in SQLite.
- Extensible parser registry — new sources (e.g. ArduPilot dataflash logs) drop
  into `src/server/parsers/`.

## Requirements

- [Bun](https://bun.sh) 1.3+ (no Node.js needed).

## Quick start (development)

```bash
bun install
bun run dev
```

Open <http://localhost:5173> — the Vite dev server with hot reload. It proxies
`/api` to the Bun server on `:5005`.

## Production / single-port

```bash
bun run build      # builds the React app to dist/web
bun run start      # serves API + web on http://localhost:5005
```

Configure with env vars: `PORT` (default 5005), `HOST` (default 127.0.0.1),
`DATA_DIR` (default ./data).

## Run at boot (Windows service)

See [`service/README.md`](service/README.md):

```powershell
# elevated PowerShell, from the project root
.\service\install-service.ps1
```

## Project layout

```
src/
  shared/types.ts        Types shared by server and web
  server/                Bun + Hono API, bun:sqlite, parser registry
  web/                   React + Vite frontend (Plotly.js)
service/                 NSSM install/uninstall scripts
```

## API

| Method | Path                 | Body / notes                         |
| ------ | -------------------- | ------------------------------------ |
| GET    | `/api/health`        | status + available parsers           |
| POST   | `/api/parse`         | `{ text }` → Table                   |
| POST   | `/api/upload`        | multipart `file` → Table             |
| GET    | `/api/sessions`      | list summaries                       |
| GET    | `/api/sessions/:id`  | full session                         |
| POST   | `/api/sessions`      | `{ name, table, config }` → created  |
| PUT    | `/api/sessions/:id`  | update                               |
| DELETE | `/api/sessions/:id`  | delete                               |

## Adding a new data source

Implement the `Parser` interface in `src/server/parsers/` and register it in
`registry.ts`. Example placeholder for the future ArduPilot dataflash parser:
`dataflash.ts` would handle `.bin` / `.log` uploads and return a `Table`.
