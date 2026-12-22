import { normalizeVirtualPath } from "./python-virtual-fs";

export type PythonExecutionMode = "PYODIDE" | "TRACE_SIMULATION";
export type PythonExecutionStatus = "ok" | "error" | "timeout" | "terminated";

export interface PythonResourceLimits {
  maxOutputBytes: number;
  maxStderrBytes: number;
  maxFiles: number;
  maxFileBytes: number;
  maxTotalFileBytes: number;
}

export const DEFAULT_PYTHON_RESOURCE_LIMITS: PythonResourceLimits = {
  maxOutputBytes: 100_000,
  maxStderrBytes: 100_000,
  maxFiles: 100,
  maxFileBytes: 1_000_000,
  maxTotalFileBytes: 5_000_000,
};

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
  resourceLimits?: PythonResourceLimits;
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
  const worker = new Worker(new URL("./pyodide-worker.ts", import.meta.url), { type: "module" });
  const ready = new Promise<void>((resolve, reject) => {
    const onMessage = (event: MessageEvent<PythonWorkerReadyMessage>): void => {
      if (event.data?.type === "ready") {
        worker.removeEventListener("message", onMessage as EventListener);
        worker.removeEventListener("error", onError as EventListener);
        resolve();
      } else if (event.data?.type === "ready-error") {
        worker.removeEventListener("message", onMessage as EventListener);
        worker.removeEventListener("error", onError as EventListener);
        reject(new Error(event.data.message));
      }
    };
    const onError = (event: ErrorEvent): void => {
      worker.removeEventListener("message", onMessage as EventListener);
      worker.removeEventListener("error", onError as EventListener);
      reject(new Error(event.message || "PYODIDE_WORKER_ERROR"));
    };
    worker.addEventListener("message", onMessage as EventListener);
    worker.addEventListener("error", onError as EventListener);
  });
  return Object.assign(worker as unknown as PythonWorkerLike, { ready });
}

export interface PythonWorkerResponse {
  type: "result";
  requestId: string;
  result: PythonWorkerResult;
}

export type PythonWorkerReadyMessage =
  | { type: "ready" }
  | { type: "ready-error"; message: string };

export interface PythonWorkerLike {
  /** Cold Pyodide startup is initialization, not learner-code execution. */
  ready?: Promise<void>;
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
  resourceLimits: Partial<PythonResourceLimits> = {},
): PythonWorkerRequest {
  const limits = { ...DEFAULT_PYTHON_RESOURCE_LIMITS, ...resourceLimits, maxOutputBytes };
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
    resourceLimits: limits,
    cleanWorkspace: true,
  };
}

export function resolvePythonResourceLimits(
  request?: Partial<PythonResourceLimits> & { maxOutputBytes?: number },
): PythonResourceLimits {
  return {
    ...DEFAULT_PYTHON_RESOURCE_LIMITS,
    ...(request ?? {}),
    ...(request?.maxOutputBytes === undefined ? {} : { maxOutputBytes: request.maxOutputBytes }),
  };
}

export function validatePythonFiles(files: Record<string, string>, requestedLimits?: Partial<PythonResourceLimits>): PythonWorkerResult | undefined {
  try {
    const limits = resolvePythonResourceLimits(requestedLimits);
    const entries = Object.entries(files);
    if (entries.length > limits.maxFiles) throw new Error("VIRTUAL_FILE_COUNT_LIMIT");
    let totalBytes = 0;
    for (const [path, content] of Object.entries(files)) {
      if (normalizeVirtualPath(path) === "/workspace" || typeof content !== "string") throw new Error("VIRTUAL_PATH_OUTSIDE_WORKSPACE");
      const bytes = new TextEncoder().encode(content).length;
      if (bytes > limits.maxFileBytes) throw new Error("VIRTUAL_FILE_SIZE_LIMIT");
      totalBytes += bytes;
    }
    if (totalBytes > limits.maxTotalFileBytes) throw new Error("VIRTUAL_FILE_TOTAL_LIMIT");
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
