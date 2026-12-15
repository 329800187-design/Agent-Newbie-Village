import { InMemoryVirtualFileSystem, normalizeVirtualPath } from "../packages/learning-runtime/src/python-virtual-fs";
import { enforcePythonPolicy, makePythonWorkerRequest, validatePythonFiles } from "../packages/learning-runtime/src/python-worker";

describe("Phase 3.2 Python security boundary", () => {
  it("rejects host files, network, package installation, path escapes, and oversized code", () => {
    expect(enforcePythonPolicy('open("/etc/passwd")')?.stderr).toBe("HOST_FILE_ACCESS_DISABLED");
    expect(enforcePythonPolicy('open("/workspace/../secret")')?.stderr).toBe("HOST_FILE_ACCESS_DISABLED");
    expect(enforcePythonPolicy("import requests")?.stderr).toBe("NETWORK_DISABLED");
    expect(enforcePythonPolicy("import js\njs.fetch('https://example.com')")?.stderr).toBe("JAVASCRIPT_BRIDGE_DISABLED");
    expect(enforcePythonPolicy("from js import XMLHttpRequest")?.stderr).toBe("JAVASCRIPT_BRIDGE_DISABLED");
    expect(enforcePythonPolicy("postMessage({'ok': True})")?.stderr).toBe("JAVASCRIPT_BRIDGE_DISABLED");
    expect(enforcePythonPolicy("import subprocess")?.stderr).toBe("PACKAGE_INSTALL_DISABLED");
    expect(enforcePythonPolicy("x = " + "1".repeat(100_001))?.stderr).toBe("INPUT_TOO_LARGE");
  });

  it("normalizes virtual files and refuses paths outside /workspace", () => {
    expect(normalizeVirtualPath("notes/source.md")).toBe("/workspace/notes/source.md");
    expect(() => normalizeVirtualPath("/workspace/../secret.txt")).toThrow("VIRTUAL_PATH_ESCAPE");
    expect(validatePythonFiles({ "/workspace/source.md": "ok" })).toBeUndefined();
    expect(validatePythonFiles({ "/workspace/../secret.txt": "no" })?.stderr).toBe("VIRTUAL_PATH_ESCAPE");
    expect(() => new InMemoryVirtualFileSystem({ "/workspace/source.md": "ok" }).readFile("/workspace/source.md")).not.toThrow();
  });

  it("carries an explicit output limit into every worker request", () => {
    const request = makePythonWorkerRequest("security-1", "print('ok')", {}, 1000, {}, 256);
    expect(request.maxOutputBytes).toBe(256);
    expect(request.allowNetwork).toBe(false);
    expect(request.allowHostFile).toBe(false);
    expect(request.allowPackageInstall).toBe(false);
    expect(request.cleanWorkspace).toBe(true);
  });
});
