import { describe, expect, it } from "vitest";
import { InMemoryVirtualFileSystem } from "../packages/learning-runtime/src/python-virtual-fs";
import { PYTHON_EXPERIMENTS } from "../packages/learning-runtime/src/python-experiments";
import { PythonRuntime } from "../packages/learning-runtime/src/python-runtime";
import { createNodePyodideWorker } from "../packages/learning-runtime/src/pyodide-node-adapter";

describe("Phase 3.2 Python Lab", () => {
  it("keeps virtual files under /workspace and supports real file operations", () => {
    const fs = new InMemoryVirtualFileSystem({ "/workspace/input.txt": "hello" });
    expect(fs.readFile("/workspace/input.txt")).toBe("hello");
    fs.writeFile("/workspace/out/result.txt", "done");
    expect(fs.listDir("/workspace/out")).toEqual(["result.txt"]);
    expect(() => fs.writeFile("/etc/passwd", "no")).toThrow("VIRTUAL_PATH_OUTSIDE_WORKSPACE");
  });

  it("keeps PY07 as a real virtual-file experiment", () => {
    expect(PYTHON_EXPERIMENTS.find(experiment => experiment.id === "PY07")?.code).toContain("/workspace/virtual.txt");
  });

  it("runs PY07 through real Pyodide and returns the virtual file snapshot", async () => {
    const experiment = PYTHON_EXPERIMENTS.find(item => item.id === "PY07")!;
    const runtime = new PythonRuntime({ mode: "PYODIDE", workerFactory: () => createNodePyodideWorker() });
    const result = await runtime.execute({ code: experiment.code, input: experiment.input, timeoutMs: 10_000 });
    expect(result.status).toBe("ok");
    expect(result.stdout).toBe("hello file\n");
    expect(result.files?.["/workspace/virtual.txt"]).toBe("hello file");
  }, 30_000);
});
