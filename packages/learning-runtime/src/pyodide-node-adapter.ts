import { loadPyodide, type PyodideAPI } from "pyodide";
import { enforcePythonPolicy } from "./python-worker";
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
    const started = Date.now();
    try {
      pyodidePromise ??= loadPyodide();
      const pyodide = await pyodidePromise;
      if (terminated) return;
      const stdout: string[] = [];
      const stderr: string[] = [];
      pyodide.setStdout({ batched: (value: string) => stdout.push(value) });
      pyodide.setStderr({ batched: (value: string) => stderr.push(value) });
      pyodide.globals.set("input", pyodide.toPy(request.input));
      await pyodide.runPythonAsync(request.code, { filename: `python-${request.requestId}.py` });
      const result = {
        mode: "PYODIDE" as const,
        status: "ok" as const,
        stdout: stdout.length ? `${stdout.join("\n")}\n` : "",
        stderr: stderr.length ? `${stderr.join("\n")}\n` : "",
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
