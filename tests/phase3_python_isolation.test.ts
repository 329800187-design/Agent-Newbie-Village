import {
  PythonRuntime,
  type PythonWorkerLike,
  type PythonWorkerResponse,
} from "../packages/learning-runtime/src/python-runtime";

describe("Phase 3 Python worker isolation contract", () => {
  it("sends restrictive worker flags and ignores stale responses", async () => {
    const worker = new ScriptedWorker();
    const runtime = new PythonRuntime({ mode: "PYODIDE", workerFactory: () => worker });
    const promise = runtime.execute({ code: "print(2)", input: { value: 2 } });
    const request = worker.posted[0] as { requestId: string; allowNetwork: boolean; allowHostFile: boolean; allowPackageInstall: boolean };
    expect(request.allowNetwork).toBe(false);
    expect(request.allowHostFile).toBe(false);
    expect(request.allowPackageInstall).toBe(false);
    worker.emit({ type: "result", requestId: "stale-request", result: { mode: "PYODIDE", status: "ok", stdout: "stale", stderr: "", trace: [] } });
    worker.emit({ type: "result", requestId: request.requestId, result: { mode: "PYODIDE", status: "ok", stdout: "2\n", stderr: "", trace: [{ kind: "PYODIDE", message: "worker" }] } });
    await expect(promise).resolves.toMatchObject({ stdout: "2\n", status: "ok" });
  });

  it("keeps policy enforcement explicitly unverified for an injected real worker", async () => {
    const worker = new ScriptedWorker();
    const runtime = new PythonRuntime({ mode: "PYODIDE", workerFactory: () => worker });
    const promise = runtime.execute({ code: "print(4)", input: {} });
    const request = worker.posted[0] as { requestId: string };
    worker.emit({ type: "result", requestId: request.requestId, result: { mode: "PYODIDE", status: "ok", stdout: "4\n", stderr: "", trace: [] } });
    const result = await promise;
    expect(result.status).toBe("ok");
    expect(result.mode).toBe("PYODIDE");
  });

  it("rejects an unknown worker message without updating the active request", async () => {
    const worker = new ScriptedWorker();
    const runtime = new PythonRuntime({ mode: "PYODIDE", workerFactory: () => worker });
    const promise = runtime.execute({ code: "print(3)", input: {} });
    worker.emit({ type: "unexpected", requestId: "wrong", result: { mode: "PYODIDE", status: "ok", stdout: "wrong", stderr: "", trace: [] } } as never);
    const request = worker.posted[0] as { requestId: string };
    worker.emit({ type: "result", requestId: request.requestId, result: { mode: "PYODIDE", status: "ok", stdout: "3\n", stderr: "", trace: [] } });
    await expect(promise).resolves.toMatchObject({ stdout: "3\n" });
  });
});

class ScriptedWorker implements PythonWorkerLike {
  onmessage: ((event: MessageEvent<PythonWorkerResponse>) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  posted: unknown[] = [];
  terminated = false;

  postMessage(message: unknown): void {
    this.posted.push(message);
  }

  terminate(): void {
    this.terminated = true;
  }

  emit(response: PythonWorkerResponse): void {
    this.onmessage?.({ data: response } as MessageEvent<PythonWorkerResponse>);
  }
}
