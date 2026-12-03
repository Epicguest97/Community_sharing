import { defineConfig } from "vite";
import { resolve } from "node:path";
export default defineConfig({
  root: "frontend",
  build: { outDir: "dist", emptyOutDir: true },
  server: { proxy: { "/api": "http://localhost:3000" } },
});
