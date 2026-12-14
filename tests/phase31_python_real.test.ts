import { PYTHON_EXPERIMENTS } from "../packages/learning-runtime/src/python-experiments";
import { PythonRuntime } from "../packages/learning-runtime/src/python-runtime";
import { createNodePyodideWorker } from "../packages/learning-runtime/src/pyodide-node-adapter";

describe("Phase 3.1 Python Lab", () => {
  it("publishes fourteen real experiment contracts with normal and failure cases", () => {
    expect(PYTHON_EXPERIMENTS).toHaveLength(14);
    expect(new Set(PYTHON_EXPERIMENTS.map(item => item.id)).size).toBe(14);
    for (const experiment of PYTHON_EXPERIMENTS) {
      expect(experiment.code, experiment.id).not.toMatch(/TODO|待实现/);
      expect(experiment.failureCode, experiment.id).toBeTruthy();
      expect(experiment.validate, experiment.id).toBeTypeOf("function");
    }
  });

  it("executes Python through the local Pyodide worker adapter", async () => {
    const runtime = new PythonRuntime({ mode: "PYODIDE", workerFactory: () => createNodePyodideWorker() });
    const result = await runtime.execute({ code: 'print(input["value"] + 2)', input: { value: 3 }, timeoutMs: 10_000 });
    expect(result.mode).toBe("PYODIDE");
    expect(result.status).toBe("ok");
    expect(result.stdout).toBe("5\n");
    expect(result.trace.some(event => event.kind === "PYODIDE")).toBe(true);
  }, 30_000);

  it("runs all fourteen positive experiment fixtures in real Pyodide", async () => {
    const runtime = new PythonRuntime({ mode: "PYODIDE", workerFactory: () => createNodePyodideWorker() });
    for (const experiment of PYTHON_EXPERIMENTS) {
      const result = await runtime.execute({ code: experiment.code, input: experiment.input, timeoutMs: 10_000 });
      expect(result.mode, experiment.id).toBe("PYODIDE");
      expect(result.status, experiment.id).toBe("ok");
      expect(experiment.validate(result.stdout, result.status), experiment.id).toBe(true);
    }
  }, 60_000);

  it("enforces file and network policy before real execution", async () => {
    const runtime = new PythonRuntime({ mode: "PYODIDE", workerFactory: () => createNodePyodideWorker() });
    const file = await runtime.execute({ code: 'open("/etc/passwd")', input: {} });
    const network = await runtime.execute({ code: "import requests", input: {} });
    expect(file.status).toBe("error");
    expect(file.stderr).toContain("HOST_FILE_ACCESS_DISABLED");
    expect(network.status).toBe("error");
    expect(network.stderr).toContain("NETWORK_DISABLED");
  }, 30_000);
});
