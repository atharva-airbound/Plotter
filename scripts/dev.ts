/**
 * Dev launcher: runs the Bun API server (with --watch) and the Vite dev server
 * side by side. Open http://localhost:5173 for the HMR frontend; it proxies
 * /api to the Bun server.
 */
const procs = [
  Bun.spawn(["bun", "--watch", "src/server/index.ts"], {
    stdout: "inherit",
    stderr: "inherit",
    env: { ...process.env, NODE_ENV: "development" },
  }),
  Bun.spawn(["bunx", "vite"], {
    stdout: "inherit",
    stderr: "inherit",
    env: { ...process.env },
  }),
];

function shutdown() {
  for (const p of procs) p.kill();
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

await Promise.race(procs.map((p) => p.exited));
shutdown();

export {};
