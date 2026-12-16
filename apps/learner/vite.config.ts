import { fileURLToPath } from "node:url";
import { createReadStream } from "node:fs";
import { cp, mkdir } from "node:fs/promises";
import { defineConfig } from "vite";

const root = fileURLToPath(new URL(".", import.meta.url));
const pyodideSource = fileURLToPath(new URL("../../node_modules/pyodide/", import.meta.url));
const pyodideOutput = fileURLToPath(new URL("../../dist/learner/pyodide/", import.meta.url));
const pyodideFiles = ["pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"];

export default defineConfig({
  root,
  server: { host: "127.0.0.1", port: 4173 },
  preview: { host: "127.0.0.1", port: 4173 },
  build: {
    outDir: fileURLToPath(new URL("../../dist/learner/", import.meta.url)),
    emptyOutDir: true,
  },
  worker: { format: "es" },
  plugins: [{
    name: "copy-local-pyodide-runtime",
    configureServer(server) {
      server.middlewares.use((_request, response, next) => {
        response.setHeader("X-Agent-Village-Server", "phase34-offline");
        response.setHeader("X-Agent-Village-Product", "agent-village-phase32");
        next();
      });
      server.middlewares.use("/pyodide", (request, response, next) => {
        const rawPath = request.url?.split("?", 1)[0] ?? "";
        const file = decodeURIComponent(rawPath.replace(/^\/pyodide\//u, "").replace(/^\//u, ""));
        if (!pyodideFiles.includes(file)) { next(); return; }
        const stream = createReadStream(`${pyodideSource}${file}`);
        const contentType = file.endsWith(".wasm") ? "application/wasm" : file.endsWith(".zip") ? "application/zip" : file.endsWith(".json") ? "application/json" : "text/javascript";
        response.statusCode = 200;
        response.setHeader("Content-Type", contentType);
        stream.on("error", next);
        stream.pipe(response);
      });
    },
    async closeBundle() {
      await mkdir(pyodideOutput, { recursive: true });
      await Promise.all(pyodideFiles.map(file => cp(`${pyodideSource}${file}`, `${pyodideOutput}${file}`)));
    },
  }],
});
