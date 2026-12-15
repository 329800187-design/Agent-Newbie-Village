import { normalizeVirtualPath } from "./python-virtual-fs";

export type PythonExecutionMode = "PYODIDE" | "TRACE_SIMULATION";
export type PythonExecutionStatus = "ok" | "error" | "timeout" | "terminated";

export interface PythonWorkerRequest {
  type: "execute";
  requestId: string;
  code: string;
  input: Record<string, unknown>;
  timeoutMs: number;
  allowNetwork: false;
  allowHostFile: false;
  allowPackageInstall: false;
  files?: Record<string, string>;
  maxOutputBytes?: number;
  cleanWorkspace: true;
}

export interface PythonTraceEvent {
  kind: "SIMULATION" | "PYODIDE" | "ERROR" | "POLICY" | "TRACE";
  message: string;
  line?: number;
}

export interface PythonWorkerResult {
  mode: PythonExecutionMode;
  status: PythonExecutionStatus;
  stdout: string;
  stderr: string;
  trace: PythonTraceEvent[];
  output?: unknown;
  executionDuration?: number;
  resultHash?: string;
  files?: Record<string, string>;
}

export function enforcePythonPolicy(code: string): PythonWorkerResult | undefined {
  const trace: PythonTraceEvent[] = [];
  if (new TextEncoder().encode(code).length > 100_000) {
    trace.push({ kind: "POLICY", message: "INPUT_TOO_LARGE" });
    return { mode: "PYODIDE", status: "error", stdout: "", stderr: "INPUT_TOO_LARGE", trace };
  }
  const fileLiterals = [...code.matchAll(/\b(?:open|Path)\s*\(\s*["']([^"']+)["']/gu)].map(match => match[1]);
  const hasDynamicFilePath = /\b(?:open|Path)\s*\(\s*[^"']/u.test(code);
  const hasVirtualPathEscape = fileLiterals.some(path => {
    if (!path.startsWith("/workspace/")) return false;
    try { normalizeVirtualPath(path); return false; } catch { return true; }
  });
  if (hasDynamicFilePath || fileLiterals.some(path => path.startsWith("/") && !path.startsWith("/workspace/")) || hasVirtualPathEscape) {
    trace.push({ kind: "POLICY", message: "HOST_FILE_ACCESS_DISABLED" });
    return { mode: "PYODIDE", status: "error", stdout: "", stderr: "HOST_FILE_ACCESS_DISABLED", trace };
  }
  if (/\b(import|from)\s+(requests|urllib|socket|httpx)\b/u.test(code)) {
    trace.push({ kind: "POLICY", message: "NETWORK_DISABLED" });
    return { mode: "PYODIDE", status: "error", stdout: "", stderr: "NETWORK_DISABLED", trace };
  }
  // Pyodide intentionally exposes a JavaScript FFI. The learner sandbox does
  // not grant that bridge: CSP limits browser connections, while this explicit
  // policy prevents Python from reaching fetch/XHR/WebSocket/Worker APIs via
  // ``import js``. This is a product boundary, not an OS-level sandbox claim.
  if (/\b(?:import\s+js\b|from\s+js\b\s+import|js\s*\.\s*(?:fetch|XMLHttpRequest|WebSocket|WorkerGlobalScope|postMessage)|\b(?:XMLHttpRequest|WebSocket|WorkerGlobalScope|postMessage)\b)/u.test(code)) {
    trace.push({ kind: "POLICY", message: "JAVASCRIPT_BRIDGE_DISABLED" });
    return { mode: "PYODIDE", status: "error", stdout: "", stderr: "JAVASCRIPT_BRIDGE_DISABLED", trace };
  }
  if (/\b(pip|micropip|subprocess)\b|\binstall\s*\(/u.test(code)) {
    trace.push({ kind: "POLICY", message: "PACKAGE_INSTALL_DISABLED" });
    return { mode: "PYODIDE", status: "error", stdout: "", stderr: "PACKAGE_INSTALL_DISABLED", trace };
  }
  return undefined;
}

export function createBrowserPyodideWorker(): PythonWorkerLike {
  if (typeof Worker === "undefined") throw new Error("PYODIDE_WORKER_UNAVAILABLE");
  return new Worker(new URL("./pyodide-worker.ts", import.meta.url), { type: "module" }) as unknown as PythonWorkerLike;
}

export interface PythonWorkerResponse {
  type: "result";
  requestId: string;
  result: PythonWorkerResult;
}

export interface PythonWorkerLike {
  postMessage(message: PythonWorkerRequest): void;
  terminate(): void;
  onmessage: ((event: MessageEvent<PythonWorkerResponse>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
}

export function makePythonWorkerRequest(
  requestId: string,
  code: string,
  input: Record<string, unknown>,
  timeoutMs: number,
  files: Record<string, string> = {},
  maxOutputBytes = 100_000,
): PythonWorkerRequest {
  return {
    type: "execute",
    requestId,
    code,
    input,
    timeoutMs,
    allowNetwork: false,
    allowHostFile: false,
    allowPackageInstall: false,
    files,
    maxOutputBytes,
    cleanWorkspace: true,
  };
}

export function validatePythonFiles(files: Record<string, string>): PythonWorkerResult | undefined {
  try {
    for (const [path, content] of Object.entries(files)) {
      if (normalizeVirtualPath(path) === "/workspace" || typeof content !== "string") throw new Error("VIRTUAL_PATH_OUTSIDE_WORKSPACE");
    }
    return undefined;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { mode: "PYODIDE", status: "error", stdout: "", stderr: message, trace: [{ kind: "POLICY", message }] };
  }
}

/**
 * Adapter hook for a real module Worker. The Pyodide loader belongs behind
 * this boundary so the learning runtime never silently falls back to a CDN
 * or exposes host APIs to learner code.
 */
export function installPythonWorker(
  execute: (request: PythonWorkerRequest) => Promise<PythonWorkerResult>,
  workerScope: { onmessage: ((event: MessageEvent<PythonWorkerRequest>) => void) | null; postMessage(message: PythonWorkerResponse): void },
): void {
  workerScope.onmessage = async (event) => {
    const request = event.data;
    const result = await execute(request);
    workerScope.postMessage({ type: "result", requestId: request.requestId, result });
  };
}
