import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("../dist/learner/", import.meta.url)));
const args = new Map();
for (let index = 2; index < process.argv.length; index += 2) args.set(process.argv[index], process.argv[index + 1]);
const host = args.get("--host") ?? "127.0.0.1";
const port = Number(args.get("--port") ?? 4173);
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".wasm": "application/wasm",
  ".zip": "application/zip",
  ".png": "image/png",
};

if (!existsSync(join(root, "index.html"))) {
  console.error(`START_BLOCKED: prebuilt learner bundle is missing at ${root}`);
  process.exit(2);
}

const server = createServer((request, response) => {
  const requestPath = decodeURIComponent((request.url ?? "/").split("?", 1)[0]);
  const relative = requestPath === "/" ? "index.html" : requestPath.replace(/^\//u, "");
  const candidate = resolve(normalize(join(root, relative)));
  const safe = candidate === root || candidate.startsWith(`${root}/`);
  const file = safe && existsSync(candidate) && statSync(candidate).isFile() ? candidate : join(root, "index.html");
  response.statusCode = 200;
  response.setHeader("Content-Type", mime[extname(file)] ?? "application/octet-stream");
  createReadStream(file).on("error", error => { response.statusCode = 500; response.end(String(error)); }).pipe(response);
});

server.listen(port, host, () => console.log(`OFFLINE_LEARNER_URL=http://${host}:${port}/`));
