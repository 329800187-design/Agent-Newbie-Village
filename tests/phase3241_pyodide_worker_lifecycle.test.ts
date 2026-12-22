import { describe, expect, it } from "vitest";
import { PythonRuntime } from "../packages/learning-runtime/src/python-runtime";
import { createNodePyodideWorker, getNodePyodideWorkerDiagnostics } from "../packages/learning-runtime/src/pyodide-node-adapter";

const makeRuntime = (): PythonRuntime => new PythonRuntime({
  mode: "PYODIDE",
  workerFactory: createNodePyodideWorker,
  defaultTimeoutMs: 10_000,
});

describe("3.2.4.1 Pyodide worker lifecycle", () => {
  it("keeps independent executions isolated", async () => {
    const first = makeRuntime();
    const firstResult = await first.execute({ code: "value = 41\nprint(value)", input: {} });
    const second = makeRuntime();
    const secondResult = await second.execute({ code: 'print("value" in globals())', input: {} });

    expect(firstResult.status).toBe("ok");
    expect(firstResult.stdout).toBe("41\n");
    expect(secondResult.status).toBe("ok");
    expect(secondResult.stdout).toBe("False\n");
  }, 30_000);

  it("reuses the initialized runtime for serial executions", async () => {
    const runtime = makeRuntime();
    const results = [];
    for (const value of [2, 3, 5, 7]) {
      results.push(await runtime.execute({ code: 'print(input["value"] * 2)', input: { value } }));
    }

    expect(results.map(result => result.status)).toEqual(["ok", "ok", "ok", "ok"]);
    expect(results.map(result => result.stdout)).toEqual(["4\n", "6\n", "10\n", "14\n"]);
  }, 30_000);

  it("serializes parallel requests and closes every worker", async () => {
    const results = await Promise.all([11, 13, 17, 19].map(value => makeRuntime().execute({
      code: 'print(input["value"] + 1)',
      input: { value },
    })));

    expect(results.map(result => result.status)).toEqual(["ok", "ok", "ok", "ok"]);
    expect(results.map(result => result.stdout)).toEqual(["12\n", "14\n", "18\n", "20\n"]);
    const diagnostics = getNodePyodideWorkerDiagnostics();
    console.log(`PYODIDE_WORKER_DIAGNOSTICS=${JSON.stringify(diagnostics)}`);
    console.log(`WORKER_LEAK=${diagnostics.activeWorkers}`);
    expect(diagnostics.activeWorkers).toBe(0);
    expect(diagnostics.queuedExecutions).toBe(0);
    expect(diagnostics.activeExecutions).toBe(0);
    expect(diagnostics.createdWorkers).toBe(diagnostics.terminatedWorkers);
  }, 30_000);
});
