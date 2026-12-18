import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, posix, resolve, win32 } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { PRODUCT_MARKER, PRODUCT_SERVER_IDENTITY } from "./local-runtime.mjs";
import { resolveStaticPath } from "./path-boundary.mjs";

const root = resolve(fileURLToPath(new URL("../dist/learner/", import.meta.url)));
const pathApi = process.platform === "win32" ? win32 : posix;
const args = new Map();
for (let index = 2; index < process.argv.length; index += 2) args.set(process.argv[index], process.argv[index + 1]);
const host = args.get("--host") ?? "127.0.0.1";
const port = Number(args.get("--port") ?? 4173);
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".wasm": "application/wasm",
  ".zip": "application/zip",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};
// Pyodide uses WebAssembly inside the Worker. `wasm-unsafe-eval` permits that
// WebAssembly compilation path without enabling JavaScript eval or remote
// script sources.
const csp = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; child-src 'self'; connect-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; font-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'";

function setSecurityHeaders(response) {
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.setHeader("Content-Security-Policy", csp);
  response.setHeader("X-Agent-Village-Server", PRODUCT_SERVER_IDENTITY);
  response.setHeader("X-Agent-Village-Product", PRODUCT_MARKER);
}

if (!existsSync(join(root, "index.html"))) {
  console.error(`START_BLOCKED: prebuilt learner bundle is missing at ${root}`);
  process.exit(2);
}

const server = createServer((request, response) => {
  let requestPath;
  try {
    requestPath = decodeURIComponent((request.url ?? "/").split("?", 1)[0]);
  } catch {
    response.statusCode = 400;
    response.setHeader("Content-Type", "text/plain; charset=utf-8");
    setSecurityHeaders(response);
    response.end("BAD_REQUEST");
    return;
  }
  const { candidate, safe } = resolveStaticPath(root, requestPath, pathApi);
  let isFile = false;
  try { isFile = safe && existsSync(candidate) && statSync(candidate).isFile(); } catch { isFile = false; }
  if (!isFile) {
    response.statusCode = 404;
    response.setHeader("Content-Type", "text/plain; charset=utf-8");
    setSecurityHeaders(response);
    response.end("NOT_FOUND");
    return;
  }
  response.statusCode = 200;
  response.setHeader("Content-Type", mime[extname(candidate).toLowerCase()] ?? "application/octet-stream");
  setSecurityHeaders(response);
  if (request.method === "HEAD") { response.end(); return; }
  createReadStream(candidate).on("error", error => { response.statusCode = 500; response.end(String(error)); }).pipe(response);
});

server.listen(port, host, () => console.log(`OFFLINE_LEARNER_URL=http://${host}:${port}/`));
