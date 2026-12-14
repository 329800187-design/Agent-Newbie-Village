import { loadPyodide, type PyodideAPI } from "pyodide";
import { enforcePythonPolicy, installPythonWorker, type PythonWorkerRequest, type PythonWorkerResult } from "./python-worker";

let pyodidePromise: Promise<PyodideAPI> | undefined;
function getPyodide(): Promise<PyodideAPI> {
  pyodidePromise ??= loadPyodide({ indexURL: new URL("/pyodide/", self.location.origin).href });
  return pyodidePromise;
}

async function execute(request: PythonWorkerRequest): Promise<PythonWorkerResult> {
  const policy = enforcePythonPolicy(request.code);
  if (policy) return policy;
  if (request.code.length > 100_000) return { mode: "PYODIDE", status: "error", stdout: "", stderr: "INPUT_TOO_LARGE", trace: [{ kind: "POLICY", message: "INPUT_TOO_LARGE" }] };
  const started = performance.now();
  try {
    const pyodide = await getPyodide();
    const stdout: string[] = [];
    const stderr: string[] = [];
    pyodide.setStdout({ batched: (value: string) => stdout.push(value) });
    pyodide.setStderr({ batched: (value: string) => stderr.push(value) });
    pyodide.globals.set("input", pyodide.toPy(request.input));
    await pyodide.runPythonAsync(request.code, { filename: `python-${request.requestId}.py` });
    pyodide.globals.delete("input");
    const output = stdout.length ? `${stdout.join("\n")}\n` : "";
    if (output.length > 100_000) return { mode: "PYODIDE", status: "error", stdout: "", stderr: "OUTPUT_TOO_LARGE", trace: [{ kind: "POLICY", message: "OUTPUT_TOO_LARGE" }] };
    return { mode: "PYODIDE", status: "ok", stdout: output, stderr: stderr.join("\n"), executionDuration: performance.now() - started, trace: [{ kind: "PYODIDE", message: "executed in local Web Worker" }] };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { mode: "PYODIDE", status: "error", stdout: "", stderr: message, trace: [{ kind: "ERROR", message }] };
  }
}

installPythonWorker(execute, self);
