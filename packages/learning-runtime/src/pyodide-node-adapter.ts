import { loadPyodide, type PyodideAPI } from "pyodide";
import { enforcePythonPolicy, resolvePythonResourceLimits, validatePythonFiles, type PythonResourceLimits } from "./python-worker";
import { sha256Json } from "./canonical";
import type { PythonWorkerLike, PythonWorkerRequest, PythonWorkerResponse } from "./python-worker";

let sharedPyodidePromise: Promise<PyodideAPI> | undefined;
let sharedExecutionTail: Promise<void> = Promise.resolve();
let createdWorkers = 0;
let terminatedWorkers = 0;
let queuedExecutions = 0;
let activeExecutions = 0;

function getSharedPyodide(): Promise<PyodideAPI> {
  sharedPyodidePromise ??= loadPyodide();
  return sharedPyodidePromise;
}

function enqueueExclusive(task: () => Promise<void>): void {
  queuedExecutions += 1;
  const previous = sharedExecutionTail;
  const current = previous.then(async () => {
    queuedExecutions -= 1;
    activeExecutions += 1;
    try {
      await task();
    } finally {
      activeExecutions -= 1;
    }
  }, async () => {
    queuedExecutions -= 1;
    activeExecutions += 1;
    try {
      await task();
    } finally {
      activeExecutions -= 1;
    }
  });
  sharedExecutionTail = current.then(() => undefined, () => undefined);
}

export function getNodePyodideWorkerDiagnostics(): {
  createdWorkers: number;
  terminatedWorkers: number;
  activeWorkers: number;
  queuedExecutions: number;
  activeExecutions: number;
} {
  return {
    createdWorkers,
    terminatedWorkers,
    activeWorkers: createdWorkers - terminatedWorkers,
    queuedExecutions,
    activeExecutions,
  };
}

export function createNodePyodideWorker(): PythonWorkerLike {
  let terminated = false;
  let onmessage: PythonWorkerLike["onmessage"] = null;
  let onerror: PythonWorkerLike["onerror"] = null;
  createdWorkers += 1;
  const worker: PythonWorkerLike = {
    ready: getSharedPyodide().then(() => undefined),
    get onmessage() { return onmessage; },
    set onmessage(value) { onmessage = value; },
    get onerror() { return onerror; },
    set onerror(value) { onerror = value; },
    postMessage(request: PythonWorkerRequest) {
      if (terminated) return;
      enqueueExclusive(async () => {
        if (terminated) return;
        await execute(request);
      });
    },
    terminate() {
      if (terminated) return;
      terminated = true;
      terminatedWorkers += 1;
    },
  };
  async function execute(request: PythonWorkerRequest): Promise<void> {
    const policy = enforcePythonPolicy(request.code);
    if (policy) {
      if (!terminated) onmessage?.({ data: { type: "result", requestId: request.requestId, result: policy } } as MessageEvent<PythonWorkerResponse>);
      return;
    }
    const limits = resolvePythonResourceLimits(request.resourceLimits ?? { maxOutputBytes: request.maxOutputBytes });
    const filePolicy = validatePythonFiles(request.files ?? {}, limits);
    if (filePolicy) {
      if (!terminated) onmessage?.({ data: { type: "result", requestId: request.requestId, result: filePolicy } } as MessageEvent<PythonWorkerResponse>);
      return;
    }
    const started = Date.now();
    let outputLimitExceeded = false;
    let stderrLimitExceeded = false;
    try {
      const pyodide = await getSharedPyodide();
      if (terminated) return;
      const fs = (pyodide as unknown as { FS: NodePyodideFs }).FS;
      fs.mkdirTree("/workspace");
      if (request.cleanWorkspace) clearWorkspace(fs);
      for (const [path, content] of Object.entries(request.files ?? {})) {
        if (!path.startsWith("/workspace/")) throw new Error("VIRTUAL_PATH_OUTSIDE_WORKSPACE");
        const separator = path.lastIndexOf("/");
        fs.mkdirTree(path.slice(0, separator) || "/workspace");
        fs.writeFile(path, content);
      }
      await pyodide.runPythonAsync("import os\nos.chdir('/workspace')");
      const stdout: string[] = [];
      const stderr: string[] = [];
      let stdoutBytes = 0;
      let stderrBytes = 0;
      pyodide.setStdout({ batched: (value: string) => { stdoutBytes += byteLength(value); if (stdoutBytes > limits.maxOutputBytes) { outputLimitExceeded = true; throw new ResourceLimitError("OUTPUT_TOO_LARGE"); } stdout.push(value); } });
      pyodide.setStderr({ batched: (value: string) => { stderrBytes += byteLength(value); if (stderrBytes > limits.maxStderrBytes) { stderrLimitExceeded = true; throw new ResourceLimitError("STDERR_TOO_LARGE"); } stderr.push(value); } });
      const globals = pyodide.toPy({ input: request.input });
      try {
        await pyodide.runPythonAsync(request.code, { globals, locals: globals, filename: `python-${request.requestId}.py` });
      } finally {
        globals.destroy?.();
      }
      const output = stdout.length ? `${stdout.join("\n")}\n` : "";
      const files = snapshotFiles(fs, limits);
      const result = {
        mode: "PYODIDE" as const,
        status: "ok" as const,
        stdout: output,
        stderr: stderr.length ? `${stderr.join("\n")}\n` : "",
        files,
        resultHash: await sha256Json({ stdout: output, files }),
        trace: [{ kind: "PYODIDE" as const, message: `executed in ${Date.now() - started}ms` }],
      };
      if (!terminated) onmessage?.({ data: { type: "result", requestId: request.requestId, result } } as MessageEvent<PythonWorkerResponse>);
    } catch (error) {
      if (terminated) return;
      const limitCode = outputLimitExceeded ? "OUTPUT_TOO_LARGE" : stderrLimitExceeded ? "STDERR_TOO_LARGE" : undefined;
      const message = limitCode ?? (error instanceof ResourceLimitError ? error.code : error instanceof Error ? error.message : String(error));
      onmessage?.({ data: { type: "result", requestId: request.requestId, result: {
        mode: "PYODIDE", status: "error", stdout: "", stderr: message,
        trace: [{ kind: limitCode || error instanceof ResourceLimitError ? "POLICY" : "ERROR", message }],
      } } } as MessageEvent<PythonWorkerResponse>);
    }
  }
  return worker;
}

type NodePyodideFs = {
  mkdirTree(path: string): void;
  readdir(path: string): string[];
  stat(path: string): { mode: number };
  isDir(mode: number): boolean;
  unlink(path: string): void;
  rmdir(path: string): void;
  writeFile(path: string, content: string): void;
  readFile(path: string, options?: { encoding?: string }): Uint8Array | string;
};

class ResourceLimitError extends Error {
  constructor(readonly code: string) { super(code); }
}

function byteLength(value: string): number { return new TextEncoder().encode(value).length; }

function clearWorkspace(fs: NodePyodideFs, path = "/workspace"): void {
  for (const entry of fs.readdir(path)) {
    if (entry === "." || entry === "..") continue;
    const child = `${path}/${entry}`;
    if (fs.isDir(fs.stat(child).mode)) { clearWorkspace(fs, child); fs.rmdir(child); }
    else fs.unlink(child);
  }
}

function snapshotFiles(fs: NodePyodideFs, limits: PythonResourceLimits, path = "/workspace", result: Record<string, string> = {}, totalBytes = { value: 0 }): Record<string, string> {
  for (const entry of fs.readdir(path)) {
    if (entry === "." || entry === "..") continue;
    const child = `${path}/${entry}`;
    if (fs.isDir(fs.stat(child).mode)) snapshotFiles(fs, limits, child, result, totalBytes);
    else {
      const raw = fs.readFile(child, { encoding: "utf8" });
      const content = typeof raw === "string" ? raw : new TextDecoder().decode(raw);
      const bytes = byteLength(content);
      if (Object.keys(result).length >= limits.maxFiles) throw new ResourceLimitError("VIRTUAL_FILE_COUNT_LIMIT");
      if (bytes > limits.maxFileBytes) throw new ResourceLimitError("VIRTUAL_FILE_SIZE_LIMIT");
      totalBytes.value += bytes;
      if (totalBytes.value > limits.maxTotalFileBytes) throw new ResourceLimitError("VIRTUAL_FILE_TOTAL_LIMIT");
      result[child] = content;
    }
  }
  return result;
}
