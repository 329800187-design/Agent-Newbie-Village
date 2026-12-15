import { expect, it } from "vitest";
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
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

it("keeps package engines, version pins, launcher gates, and CI on one Node policy", () => {
  const rootPackage = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
  const learnerPackage = JSON.parse(readFileSync(path.join(root, "apps/learner/package.json"), "utf8"));
  const lockfile = JSON.parse(readFileSync(path.join(root, "package-lock.json"), "utf8"));
  const expected = ">=22.12.0 <23 || >=24.0.0 <25 || >=26.0.0 <27";
  expect(rootPackage.engines.node).toBe(expected);
  expect(learnerPackage.engines.node).toBe(expected);
  expect(lockfile.packages[""].engines.node).toBe(expected);
  expect(lockfile.packages["apps/learner"].engines.node).toBe(expected);
  for (const version of ["v22.12.0", "v24.0.0", "v26.5.0"]) {
    const result = JSON.parse(execFileSync(process.execPath, [checker, "--mode=prebuilt", "--json"], {
      cwd: root, encoding: "utf8", env: { ...process.env, AGENT_VILLAGE_NODE_VERSION: version },
    }));
    expect(result.checks.find(item => item.id === "node").status, version).toBe("PASS");
  }
  const unsupported = spawnSync(process.execPath, [checker, "--mode=prebuilt", "--json"], {
    cwd: root, encoding: "utf8", env: { ...process.env, AGENT_VILLAGE_NODE_VERSION: "v23.0.0" },
  });
  expect(unsupported.status).toBe(1);
});
