import {
  PythonRuntime,
  type PythonWorkerLike,
  type PythonWorkerResponse,
} from "../packages/learning-runtime/src/python-runtime";

describe("Phase 3 Python execution boundary", () => {
  it("runs a labeled trace simulation with input-dependent output", async () => {
    const runtime = new PythonRuntime();
    const result = await runtime.execute({ code: 'print("hello")', input: {} });
    expect(result.mode).toBe("TRACE_SIMULATION");
    expect(result.status).toBe("ok");
    expect(result.stdout).toBe("hello\n");
    expect(result.trace.some((event) => event.kind === "SIMULATION")).toBe(true);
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

  it("stops known runaway code at the configured timeout", async () => {
    const runtime = new PythonRuntime({ defaultTimeoutMs: 5 });
    const result = await runtime.execute({ code: "while True:\n  pass", input: {}, timeoutMs: 5 });
    expect(result.status).toBe("timeout");
    expect(result.stderr).toContain("TIMEOUT");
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
    expect(result.mode).toBe("PYODIDE");
    expect(result.status).toBe("error");
    expect(result.stderr).toContain("PYODIDE_RUNTIME_NOT_BUNDLED");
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
}
