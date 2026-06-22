import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const SERVER_PORT = process.env.PORT ?? "5005";

// The web app lives in src/web; it is built to dist/web which the Bun server
// serves in production. In dev, Vite runs on 5173 and proxies /api to the
// Bun server on SERVER_PORT.
export default defineConfig({
  root: "src/web",
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": `http://localhost:${SERVER_PORT}`,
    },
  },
  build: {
    outDir: "../../dist/web",
    emptyOutDir: true,
  },
});
