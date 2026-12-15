import { loadPyodide, type PyodideAPI } from "pyodide";
import { enforcePythonPolicy, installPythonWorker, validatePythonFiles, type PythonWorkerRequest, type PythonWorkerResult } from "./python-worker";
import { sha256Json } from "./canonical";

let pyodidePromise: Promise<PyodideAPI> | undefined;
function getPyodide(): Promise<PyodideAPI> {
  pyodidePromise ??= loadPyodide({ indexURL: new URL("/pyodide/", self.location.origin).href });
  return pyodidePromise;
}

async function execute(request: PythonWorkerRequest): Promise<PythonWorkerResult> {
  const policy = enforcePythonPolicy(request.code);
  if (policy) return policy;
  const filePolicy = validatePythonFiles(request.files ?? {});
  if (filePolicy) return filePolicy;
  if (request.code.length > 100_000) return { mode: "PYODIDE", status: "error", stdout: "", stderr: "INPUT_TOO_LARGE", trace: [{ kind: "POLICY", message: "INPUT_TOO_LARGE" }] };
  const started = performance.now();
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
    pyodide.setStdout({ batched: (value: string) => stdout.push(value) });
    pyodide.setStderr({ batched: (value: string) => stderr.push(value) });
    pyodide.globals.set("input", pyodide.toPy(request.input));
    await pyodide.runPythonAsync(request.code, { filename: `python-${request.requestId}.py` });
    pyodide.globals.delete("input");
    const output = stdout.length ? `${stdout.join("\n")}\n` : "";
    if (new TextEncoder().encode(output).length > (request.maxOutputBytes ?? 100_000)) return { mode: "PYODIDE", status: "error", stdout: "", stderr: "OUTPUT_TOO_LARGE", trace: [{ kind: "POLICY", message: "OUTPUT_TOO_LARGE" }] };
    const files = snapshotFiles(fs);
    return { mode: "PYODIDE", status: "ok", stdout: output, stderr: stderr.join("\n"), files, resultHash: await sha256Json({ stdout: output, files }), executionDuration: performance.now() - started, trace: [{ kind: "PYODIDE", message: "executed in local Web Worker" }] };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const line = message.match(/line (\d+)/u)?.[1];
    return { mode: "PYODIDE", status: "error", stdout: "", stderr: message, trace: [{ kind: "ERROR", message, ...(line ? { line: Number(line) } : {}) }] };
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

function snapshotFiles(fs: WorkerFs, path = "/workspace"): Record<string, string> {
  const result: Record<string, string> = {};
  for (const entry of fs.readdir(path)) {
    if (entry === "." || entry === "..") continue;
    const child = `${path}/${entry}`;
    if (fs.isDir(fs.stat(child).mode)) Object.assign(result, snapshotFiles(fs, child));
    else {
      const raw = fs.readFile(child, { encoding: "utf8" });
      result[child] = typeof raw === "string" ? raw : new TextDecoder().decode(raw);
    }
  }
  return result;
}

installPythonWorker(execute, self);
