import { loadPyodide, type PyodideAPI } from "pyodide";
import { enforcePythonPolicy, validatePythonFiles } from "./python-worker";
import { sha256Json } from "./canonical";
import type { PythonWorkerLike, PythonWorkerRequest, PythonWorkerResponse } from "./python-worker";

export function createNodePyodideWorker(): PythonWorkerLike {
  let terminated = false;
  let onmessage: PythonWorkerLike["onmessage"] = null;
  let onerror: PythonWorkerLike["onerror"] = null;
  let pyodidePromise: Promise<PyodideAPI> | undefined;
  const worker: PythonWorkerLike = {
    get onmessage() { return onmessage; },
    set onmessage(value) { onmessage = value; },
    get onerror() { return onerror; },
    set onerror(value) { onerror = value; },
    postMessage(request: PythonWorkerRequest) {
      terminated = false;
      void execute(request);
    },
    terminate() { terminated = true; },
  };
  async function execute(request: PythonWorkerRequest): Promise<void> {
    const policy = enforcePythonPolicy(request.code);
    if (policy) {
      if (!terminated) onmessage?.({ data: { type: "result", requestId: request.requestId, result: policy } } as MessageEvent<PythonWorkerResponse>);
      return;
    }
    const filePolicy = validatePythonFiles(request.files ?? {});
    if (filePolicy) {
      if (!terminated) onmessage?.({ data: { type: "result", requestId: request.requestId, result: filePolicy } } as MessageEvent<PythonWorkerResponse>);
      return;
    }
    const started = Date.now();
    try {
      pyodidePromise ??= loadPyodide();
      const pyodide = await pyodidePromise;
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
      pyodide.setStdout({ batched: (value: string) => stdout.push(value) });
      pyodide.setStderr({ batched: (value: string) => stderr.push(value) });
      pyodide.globals.set("input", pyodide.toPy(request.input));
      await pyodide.runPythonAsync(request.code, { filename: `python-${request.requestId}.py` });
      const output = stdout.length ? `${stdout.join("\n")}\n` : "";
      if (new TextEncoder().encode(output).length > (request.maxOutputBytes ?? 100_000)) {
        if (!terminated) onmessage?.({ data: { type: "result", requestId: request.requestId, result: { mode: "PYODIDE", status: "error", stdout: "", stderr: "OUTPUT_TOO_LARGE", trace: [{ kind: "POLICY", message: "OUTPUT_TOO_LARGE" }] } } } as MessageEvent<PythonWorkerResponse>);
        return;
      }
      const files = snapshotFiles(fs);
      const result = {
        mode: "PYODIDE" as const,
        status: "ok" as const,
        stdout: output,
        stderr: stderr.length ? `${stderr.join("\n")}\n` : "",
        files,
        resultHash: await sha256Json({ stdout: output, files }),
        trace: [{ kind: "PYODIDE" as const, message: `executed in ${Date.now() - started}ms` }],
      };
      pyodide.globals.delete("input");
      if (!terminated) onmessage?.({ data: { type: "result", requestId: request.requestId, result } } as MessageEvent<PythonWorkerResponse>);
    } catch (error) {
      if (terminated) return;
      const message = error instanceof Error ? error.message : String(error);
      onmessage?.({ data: { type: "result", requestId: request.requestId, result: {
        mode: "PYODIDE", status: "error", stdout: "", stderr: message,
        trace: [{ kind: "ERROR", message }],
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

function clearWorkspace(fs: NodePyodideFs, path = "/workspace"): void {
  for (const entry of fs.readdir(path)) {
    if (entry === "." || entry === "..") continue;
    const child = `${path}/${entry}`;
    if (fs.isDir(fs.stat(child).mode)) { clearWorkspace(fs, child); fs.rmdir(child); }
    else fs.unlink(child);
  }
}

function snapshotFiles(fs: NodePyodideFs, path = "/workspace"): Record<string, string> {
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
