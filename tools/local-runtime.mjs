import { createServer } from "node:net";
import { get } from "node:http";

export const PRODUCT_SERVER_IDENTITY = "phase34-offline";
export const PRODUCT_MARKER = "agent-village-phase32";

export function isProductResponse({ statusCode, headers = {}, body = "" }) {
  const contentType = String(headers["content-type"] ?? "").toLowerCase();
  const identity = String(headers["x-agent-village-server"] ?? "");
  return statusCode === 200
    && contentType.startsWith("text/html")
    && identity === PRODUCT_SERVER_IDENTITY
    && String(body).includes(PRODUCT_MARKER);
}

export function productCommandMatches(commandLine, meta = {}) {
  const normalized = String(commandLine ?? "").replaceAll("\\", "/");
  const isStaticServer = normalized.includes("tools/serve-dist.mjs");
  const isDevServer = (normalized.includes("vite") || normalized.includes("dev:learner") || normalized.includes("vite.config.ts"))
    && normalized.includes("learner");
  if (!isStaticServer && !isDevServer) return false;
  const expectedPort = meta.port === undefined || meta.port === null ? "" : String(meta.port);
  if (!expectedPort) return true;
  return new RegExp(`(?:--port(?:=|\\s+))${expectedPort}(?:\\s|$)`, "u").test(normalized);
}

export function isProcessAlive(pid, processObject = process) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    processObject.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

export function portIsFree(port, host = "127.0.0.1") {
  return new Promise(resolve => {
    const probe = createServer();
    const finish = value => {
      probe.removeAllListeners();
      resolve(value);
    };
    probe.once("error", () => finish(false));
    probe.listen(port, host, () => probe.close(() => finish(true)));
  });
}

export function requestProduct(url, timeoutMs = 800) {
  return new Promise(resolve => {
    let body = "";
    const request = get(url, response => {
      response.setEncoding("utf8");
      response.on("data", chunk => { body += chunk; });
      response.on("end", () => resolve({
        statusCode: response.statusCode,
        headers: response.headers,
        body,
        valid: isProductResponse({ statusCode: response.statusCode, headers: response.headers, body }),
      }));
    });
    request.setTimeout(timeoutMs, () => {
      request.destroy();
      resolve({ valid: false, reason: "HTTP_TIMEOUT" });
    });
    request.on("error", error => resolve({ valid: false, reason: error.code ?? error.message }));
  });
}

export function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export async function waitForProcessExit(pid, timeoutMs = 10_000, processObject = process) {
  const startedAt = Date.now();
  while (isProcessAlive(pid, processObject) && Date.now() - startedAt <= timeoutMs) await sleep(100);
  return !isProcessAlive(pid, processObject);
}

export async function waitForPortRelease(port, host = "127.0.0.1", timeoutMs = 10_000) {
  const startedAt = Date.now();
  while (Date.now() - startedAt <= timeoutMs) {
    if (await portIsFree(port, host)) return true;
    await sleep(100);
  }
  return false;
}
