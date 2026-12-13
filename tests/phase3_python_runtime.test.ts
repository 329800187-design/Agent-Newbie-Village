import {
  PythonRuntime,
  type PythonWorkerLike,
  type PythonWorkerResponse,
} from "../packages/learning-runtime/src/python-runtime";

describe("Phase 3 Python execution boundary", () => {
  it("runs a labeled trace simulation with input-dependent output", async () => {
    const runtime = new PythonRuntime();
    const result = await runtime.execute({ code: "print(value)", input: { value: "hello" } });
    expect(result.mode).toBe("TRACE_SIMULATION");
    expect(result.status).toBe("ok");
    expect(result.stdout).toBe("hello\n");
    expect(result.trace.some((event) => event.kind === "SIMULATION")).toBe(true);
    const changedInput = await runtime.execute({ code: "print(value)", input: { value: "world" } });
    expect(changedInput.stdout).toBe("world\n");
  });

  it("changes the simulated result when code changes", async () => {
    const runtime = new PythonRuntime();
    const first = await runtime.execute({ code: "total = 2 + 3\nprint(total)", input: {} });
    const second = await runtime.execute({ code: "total = 2 + 4\nprint(total)", input: {} });
    expect(first.stdout).toBe("5\n");
    expect(second.stdout).toBe("6\n");
  });

  it("returns syntax and runtime errors without claiming success", async () => {
    const runtime = new PythonRuntime();
    const syntax = await runtime.execute({ code: "print(", input: {} });
    const runtimeError = await runtime.execute({ code: 'raise ValueError("bad input")', input: {} });
    expect(syntax.status).toBe("error");
    expect(syntax.stderr).toContain("SyntaxError");
    expect(runtimeError.status).toBe("error");
    expect(runtimeError.stderr).toContain("bad input");
  });

  it("does not pretend to execute unsupported control flow in simulation", async () => {
    const runtime = new PythonRuntime();
    const result = await runtime.execute({ code: 'if False:\n  print("wrong")', input: {} });
    expect(result.status).toBe("error");
    expect(result.stderr).toContain("TRACE_SIMULATION_UNSUPPORTED_CONTROL_FLOW");
    const nestedLoop = await runtime.execute({ code: "if False:\n  while True:\n    pass", input: {} });
    expect(nestedLoop.status).toBe("error");
    expect(nestedLoop.stderr).toContain("TRACE_SIMULATION_UNSUPPORTED_CONTROL_FLOW");
    const unreachableLoop = await runtime.execute({ code: "while False:\n  while True:\n    pass", input: {} });
    expect(unreachableLoop.status).toBe("error");
    expect(unreachableLoop.stderr).toContain("TRACE_SIMULATION_UNSUPPORTED_CONTROL_FLOW");
  });

  it("stops known runaway code at the configured timeout", async () => {
    const runtime = new PythonRuntime({ defaultTimeoutMs: 5 });
    const result = await runtime.execute({ code: "while True:\n  pass", input: {}, timeoutMs: 5 });
    expect(result.status).toBe("timeout");
    expect(result.stderr).toContain("TIMEOUT");
    const commented = await runtime.execute({ code: "\n# keep running\nwhile True:\n  pass", input: {}, timeoutMs: 5 });
    expect(commented.status).toBe("timeout");
  });

  it("rejects host file, network, and unknown package access", async () => {
    const runtime = new PythonRuntime();
    const hostFile = await runtime.execute({ code: 'open("/etc/passwd")', input: {} });
    const network = await runtime.execute({ code: "import requests", input: {} });
    const packageInstall = await runtime.execute({ code: "pip install unknown-package", input: {} });
    expect(hostFile.stderr).toContain("HOST_FILE_ACCESS_DISABLED");
    expect(network.stderr).toContain("NETWORK_DISABLED");
    expect(packageInstall.stderr).toContain("PACKAGE_INSTALL_DISABLED");
    expect(hostFile.status).toBe("error");
    expect(network.status).toBe("error");
    expect(packageInstall.status).toBe("error");
  });

  it("reports unavailable real Python instead of silently simulating it", async () => {
    const runtime = new PythonRuntime({ mode: "PYODIDE" });
    const result = await runtime.execute({ code: "print(1)", input: {} });
    expect(result.mode).toBe("TRACE_SIMULATION");
    expect(result.status).toBe("error");
    expect(result.stderr).toContain("PYODIDE_RUNTIME_NOT_BUNDLED");
  });

  it("terminates an earlier worker before accepting a newer execution", async () => {
    const workers: DeferredWorker[] = [];
    const runtime = new PythonRuntime({ mode: "PYODIDE", workerFactory: () => {
      const worker = new DeferredWorker();
      workers.push(worker);
      return worker;
    } });
    const first = runtime.execute({ code: "print(1)", input: {} });
    const second = runtime.execute({ code: "print(2)", input: {} });
    await expect(first).resolves.toMatchObject({ status: "terminated", stderr: "TERMINATED" });
    expect(workers[0].terminated).toBe(true);
    const request = workers[1].posted[0] as { requestId: string };
    workers[1].emit({ type: "result", requestId: request.requestId, result: { mode: "PYODIDE", status: "ok", stdout: "2\n", stderr: "", trace: [] } });
    await expect(second).resolves.toMatchObject({ status: "ok", stdout: "2\n" });
  });

  it("settles all earlier workers when three executions overlap", async () => {
    const workers: DeferredWorker[] = [];
    const runtime = new PythonRuntime({ mode: "PYODIDE", workerFactory: () => {
      const worker = new DeferredWorker();
      workers.push(worker);
      return worker;
    } });
    const first = runtime.execute({ code: "print(1)", input: {} });
    const second = runtime.execute({ code: "print(2)", input: {} });
    const third = runtime.execute({ code: "print(3)", input: {} });
    await expect(first).resolves.toMatchObject({ status: "terminated" });
    await expect(second).resolves.toMatchObject({ status: "terminated" });
    expect(workers[0].terminated).toBe(true);
    expect(workers[1].terminated).toBe(true);
    const request = workers[2].posted[0] as { requestId: string };
    workers[2].emit({ type: "result", requestId: request.requestId, result: { mode: "PYODIDE", status: "ok", stdout: "3\n", stderr: "", trace: [] } });
    await expect(third).resolves.toMatchObject({ status: "ok", stdout: "3\n" });
  });

  it("terminates a worker when its real deadline expires", async () => {
    const worker = new DeferredWorker();
    const runtime = new PythonRuntime({ mode: "PYODIDE", workerFactory: () => worker });
    const result = await runtime.execute({ code: "print(1)", input: {}, timeoutMs: 1 });
    expect(result.status).toBe("timeout");
    expect(worker.terminated).toBe(true);
  });

  it("can explicitly terminate a worker-backed execution", async () => {
    const worker = new DeferredWorker();
    const runtime = new PythonRuntime({ mode: "PYODIDE", workerFactory: () => worker });
    const promise = runtime.execute({ code: "print(1)", input: {} });
    await runtime.terminate();
    const result = await promise;
    expect(result.status).toBe("terminated");
    expect(worker.terminated).toBe(true);
  });
});

class DeferredWorker implements PythonWorkerLike {
  onmessage: ((event: MessageEvent<PythonWorkerResponse>) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  terminated = false;
  posted: unknown[] = [];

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
