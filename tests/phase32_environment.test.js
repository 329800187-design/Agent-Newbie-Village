import { expect, it } from "vitest";
import { execFileSync, spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const checker = path.join(root, "tools/check-environment.mjs");

it("distinguishes development and dependency-free prebuilt environment gates", () => {
  const dev = JSON.parse(execFileSync(process.execPath, [checker, "--mode=dev", "--json"], { cwd: root, encoding: "utf8" }));
  const prebuilt = JSON.parse(execFileSync(process.execPath, [checker, "--mode=prebuilt", "--json"], { cwd: root, encoding: "utf8" }));
  expect(dev.mode).toBe("dev");
  expect(dev.checks.find(item => item.id === "local_vite").status).toBe("PASS");
  expect(prebuilt.mode).toBe("prebuilt");
  expect(prebuilt.checks.some(item => item.id === "local_vite")).toBe(false);
  expect(prebuilt.checks.find(item => item.id === "prebuilt_learner").status).toBe("PASS");
});

it("rejects the retired Node 20 policy without changing the local process", () => {
  const result = spawnSync(process.execPath, [checker, "--mode=prebuilt", "--json"], {
    cwd: root,
    encoding: "utf8",
    env: { ...process.env, AGENT_VILLAGE_NODE_VERSION: "v20.19.0" },
  });
  expect(result.status).toBe(1);
  const report = JSON.parse(result.stdout);
  expect(report.checks.find(item => item.id === "node")).toMatchObject({ status: "NOT_READY" });
});
