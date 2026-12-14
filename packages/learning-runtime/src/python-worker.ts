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
}

export function enforcePythonPolicy(code: string): PythonWorkerResult | undefined {
  const trace: PythonTraceEvent[] = [];
  if (/\b(open|Path)\s*\(/u.test(code)) {
    trace.push({ kind: "POLICY", message: "HOST_FILE_ACCESS_DISABLED" });
    return { mode: "PYODIDE", status: "error", stdout: "", stderr: "HOST_FILE_ACCESS_DISABLED", trace };
  }
  if (/\b(import|from)\s+(requests|urllib|socket|httpx)\b/u.test(code)) {
    trace.push({ kind: "POLICY", message: "NETWORK_DISABLED" });
    return { mode: "PYODIDE", status: "error", stdout: "", stderr: "NETWORK_DISABLED", trace };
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
  };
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
