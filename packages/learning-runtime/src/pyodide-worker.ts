import { loadPyodide, type PyodideAPI } from "pyodide";
import { enforcePythonPolicy, installPythonWorker, resolvePythonResourceLimits, validatePythonFiles, type PythonResourceLimits, type PythonWorkerRequest, type PythonWorkerResult } from "./python-worker";
import { sha256Json } from "./canonical";

let pyodidePromise: Promise<PyodideAPI> | undefined;
function getPyodide(): Promise<PyodideAPI> {
  pyodidePromise ??= loadPyodide({ indexURL: new URL("/pyodide/", self.location.origin).href });
  return pyodidePromise;
}

async function execute(request: PythonWorkerRequest): Promise<PythonWorkerResult> {
  const policy = enforcePythonPolicy(request.code);
  if (policy) return policy;
  const limits = resolvePythonResourceLimits(request.resourceLimits ?? { maxOutputBytes: request.maxOutputBytes });
  const filePolicy = validatePythonFiles(request.files ?? {}, limits);
  if (filePolicy) return filePolicy;
  if (request.code.length > 100_000) return { mode: "PYODIDE", status: "error", stdout: "", stderr: "INPUT_TOO_LARGE", trace: [{ kind: "POLICY", message: "INPUT_TOO_LARGE" }] };
  const started = performance.now();
  let outputLimitExceeded = false;
  let stderrLimitExceeded = false;
  try {
    const pyodide = await getPyodide();
    const fs = (pyodide as unknown as { FS: {
      mkdirTree(path: string): void;
      readdir(path: string): string[];
      stat(path: string): { mode: number };
      isDir(mode: number): boolean;
      unlink(path: string): void;
      rmdir(path: string): void;
      writeFile(path: string, content: string): void;
      readFile(path: string, options?: { encoding?: string }): Uint8Array | string;
    } }).FS;
    fs.mkdirTree("/workspace");
    if (request.cleanWorkspace) clearWorkspace(fs);
    for (const [path, content] of Object.entries(request.files ?? {})) {
      if (!path.startsWith("/workspace/")) return { mode: "PYODIDE", status: "error", stdout: "", stderr: "VIRTUAL_PATH_OUTSIDE_WORKSPACE", trace: [{ kind: "POLICY", message: "VIRTUAL_PATH_OUTSIDE_WORKSPACE" }] };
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
    pyodide.globals.set("input", pyodide.toPy(request.input));
    await pyodide.runPythonAsync(request.code, { filename: `python-${request.requestId}.py` });
    pyodide.globals.delete("input");
    const output = stdout.length ? `${stdout.join("\n")}\n` : "";
    const files = snapshotFiles(fs, limits);
    return { mode: "PYODIDE", status: "ok", stdout: output, stderr: stderr.join("\n"), files, resultHash: await sha256Json({ stdout: output, files }), executionDuration: performance.now() - started, trace: [{ kind: "PYODIDE", message: "executed in local Web Worker" }] };
  } catch (error) {
    const limitCode = outputLimitExceeded ? "OUTPUT_TOO_LARGE" : stderrLimitExceeded ? "STDERR_TOO_LARGE" : undefined;
    const message = limitCode ?? (error instanceof ResourceLimitError ? error.code : error instanceof Error ? error.message : String(error));
    const line = message.match(/line (\d+)/u)?.[1];
    const kind = limitCode || error instanceof ResourceLimitError ? "POLICY" : "ERROR";
    return { mode: "PYODIDE", status: "error", stdout: "", stderr: message, trace: [{ kind, message, ...(line ? { line: Number(line) } : {}) }] };
  }
}

type WorkerFs = {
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

function clearWorkspace(fs: WorkerFs, path = "/workspace"): void {
  for (const entry of fs.readdir(path)) {
    if (entry === "." || entry === "..") continue;
    const child = `${path}/${entry}`;
    if (fs.isDir(fs.stat(child).mode)) {
      clearWorkspace(fs, child);
      fs.rmdir(child);
    } else fs.unlink(child);
  }
}

function snapshotFiles(fs: WorkerFs, limits: PythonResourceLimits, path = "/workspace", result: Record<string, string> = {}, totalBytes = { value: 0 }): Record<string, string> {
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

installPythonWorker(execute, self);
void getPyodide().then(() => {
  self.postMessage({ type: "ready" });
}).catch(error => {
  self.postMessage({ type: "ready-error", message: error instanceof Error ? error.message : String(error) });
});
