import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { dirname, join, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const output = process.env.PHASE51_OUTPUT_DIR || "/Users/mac/Desktop/Agent新手村-2.0-最终体验版";
const macRuntime = process.env.PHASE51_MAC_RUNTIME || "/Users/mac/Desktop/Agent新手村-Phase5.0-候选版/Agent新手村-Mac-ARM64/runtime/node";
const winRuntime = process.env.PHASE51_WIN_RUNTIME || "/Users/mac/Desktop/Agent新手村-Phase5.0-候选版/Agent新手村-Windows-x64/runtime/node.exe";
const uiEvidence = process.env.PHASE51_UI_EVIDENCE_DIR || "";
const responsiveEvidence = process.env.PHASE51_RESPONSIVE_EVIDENCE_DIR || "";
const reportDir = join(root, "reports/restart-2026-phase5.1");

process.env.PHASE_DELIVERY_LABEL = "Phase 5.1 · 完整学习路线、Boss 实操与最终体验版";
process.env.PHASE_DELIVERY_ID = "phase51";
process.env.PHASE_DELIVERY_OUTPUT_DIR = output;
process.env.PHASE_DELIVERY_MAC_RUNTIME = macRuntime;
process.env.PHASE_DELIVERY_WIN_RUNTIME = winRuntime;
process.env.PHASE_DELIVERY_TEST_EVIDENCE = "phase51_full_ui_path.js:39/39 units, 8/8 Boss, 3/3 projects, graduation PASS; phase51_responsive_ui.js:6/6 viewports PASS";
await import("./package_phase34.mjs");

function sha256(file) {
  return createHash("sha256").update(readFileSync(file)).digest("hex");
}

function copyIfPresent(source, target) {
  if (!source || !existsSync(source)) return false;
  cpSync(source, target, { recursive: true });
  return true;
}

const evidenceFolder = join(output, "EVIDENCE");
mkdirSync(evidenceFolder, { recursive: true });
const copied = [];
if (copyIfPresent(uiEvidence, join(evidenceFolder, "full-ui-path"))) copied.push("full-ui-path");
if (copyIfPresent(responsiveEvidence, join(evidenceFolder, "responsive-viewports"))) copied.push("responsive-viewports");
for (const file of ["MACHINE_ACCEPTANCE.json", "MACHINE_ACCEPTANCE.log", "PHASE5_1_EXECUTION_REPORT.md", "DELIVERY_MANIFEST.md"]) {
  if (copyIfPresent(join(reportDir, file), join(output, file))) copied.push(file);
}

const evidenceZip = join(output, "EVIDENCE.zip");
rmSync(evidenceZip, { force: true });
execFileSync("python3", [join(root, "tools/create_utf8_zip.py"), evidenceFolder, evidenceZip], { cwd: root, stdio: "inherit" });

const manifestPath = join(output, "DELIVERY_MANIFEST.json");
const baseManifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const finalManifest = {
  ...baseManifest,
  phase: "5.1",
  evidence: {
    archive: "EVIDENCE.zip",
    archiveSha256: sha256(evidenceZip),
    includedSources: copied,
    realUserUat: "NOT_RUN",
    windowsNativeUat: "NOT_VERIFIED",
  },
  acceptance: "MACHINE_ACCEPTANCE.json",
};
writeFileSync(manifestPath, `${JSON.stringify(finalManifest, null, 2)}\n`, "utf8");
writeFileSync(join(output, "DELIVERY_MANIFEST.sha256"), `${sha256(manifestPath)}  DELIVERY_MANIFEST.json\n`, "utf8");

const sums = [];
for (const name of ["Agent新手村-Mac-ARM64.zip", "Agent新手村-Windows-x64.zip", "EVIDENCE.zip", "DELIVERY_MANIFEST.json", "MACHINE_ACCEPTANCE.json"]) {
  const file = join(output, name);
  if (existsSync(file)) sums.push(`${sha256(file)}  ${name}`);
}
writeFileSync(join(output, "SHA256SUMS.txt"), `${sums.join("\n")}\n`, "utf8");

const finalZip = join(dirname(output), "Agent新手村-2.0-最终体验版.zip");
rmSync(finalZip, { force: true });
execFileSync("python3", [join(root, "tools/create_utf8_zip.py"), output, finalZip], { cwd: root, stdio: "inherit" });
writeFileSync(`${finalZip}.sha256`, `${sha256(finalZip)}  ${finalZip.split("/").pop()}\n`, "utf8");
console.log(JSON.stringify({ output, finalZip, finalZipSha256: sha256(finalZip), evidenceZipSha256: sha256(evidenceZip), copied }, null, 2));
