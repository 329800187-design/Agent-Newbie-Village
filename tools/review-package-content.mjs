import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, relative, resolve } from "node:path";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const reportPath = join(root, "reports/restart-2026-phase3.2.4/evidence/package-content-review.json");
const configPath = join(root, "apps/desktop/electron-builder.phase324.json");
const config = JSON.parse(readFileSync(configPath, "utf8"));
const distRoot = join(root, "dist/learner");
const requiredPyodide = ["pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"];
const forbidden = [
  /(^|\/)tests(\/|$)/u,
  /(^|\/)TestEvidence(\/|$)/u,
  /(^|\/)reports(\/|$)/u,
  /(^|\/)node_modules(\/|$)/u,
  /(^|\/)\.cache(\/|$)/u,
  /(^|\/)\.runtime(\/|$)/u,
  /\.map$/u,
  /playwright/u,
  /screenshot|trace\.zip|ci[-_]/iu,
];

function walk(directory) {
  if (!existsSync(directory)) return [];
  const result = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) result.push(...walk(path));
    else result.push(path);
  }
  return result;
}

function sha256(path) {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

const files = walk(distRoot).map(path => ({
  path: relative(distRoot, path),
  bytes: statSync(path).size,
  sha256: sha256(path),
})).sort((a, b) => b.bytes - a.bytes);
const forbiddenFiles = files.filter(file => forbidden.some(pattern => pattern.test(file.path)));
const missingPyodide = requiredPyodide.filter(file => !existsSync(join(distRoot, "pyodide", file)));
const publicAssetFiles = walk(join(root, "apps/learner/public/art"));
const duplicateAssets = Object.entries(publicAssetFiles.reduce((groups, path) => {
  const hash = sha256(path);
  (groups[hash] ??= []).push(relative(root, path));
  return groups;
}, {})).filter(([, paths]) => paths.length > 1).map(([sha256, paths]) => ({ sha256, paths }));
const expectedRuntimeEntries = new Set([
  "apps/desktop/main.mjs",
  "apps/desktop/preload.cjs",
  "dist/learner/**/*",
  "tools/serve-dist.mjs",
  "tools/local-runtime.mjs",
  "tools/path-boundary.mjs",
  "package.json",
]);
const unexpectedWhitelistEntries = config.files.filter(entry => !entry.startsWith("!") && !expectedRuntimeEntries.has(entry));
const packagedAppRoots = [
  join(root, "release/phase324-desktop/mac-arm64/Agent新手村.app/Contents/Resources/app"),
  join(root, "release/phase324-desktop/win-unpacked/resources/app"),
].filter(existsSync);
const packaged = packagedAppRoots.map(appRoot => {
  const packagedFiles = walk(appRoot).map(path => ({
    path: relative(appRoot, path),
    bytes: statSync(path).size,
    sha256: sha256(path),
  })).sort((a, b) => b.bytes - a.bytes);
  const packagedForbiddenFiles = packagedFiles.filter(file => forbidden.some(pattern => pattern.test(file.path)));
  const packagedMissingPyodide = requiredPyodide.filter(file => !existsSync(join(appRoot, "dist/learner/pyodide", file)));
  return {
    appRoot: relative(root, appRoot),
    files: packagedFiles.length,
    bytes: packagedFiles.reduce((sum, file) => sum + file.bytes, 0),
    missingPyodide: packagedMissingPyodide,
    forbiddenFiles: packagedForbiddenFiles,
    largestFiles: packagedFiles.slice(0, 20),
  };
});
const result = {
  generatedAt: new Date().toISOString(),
  config: relative(root, configPath),
  distExists: existsSync(distRoot),
  distFiles: files.length,
  distBytes: files.reduce((sum, file) => sum + file.bytes, 0),
  requiredPyodide,
  missingPyodide,
  forbiddenFiles,
  unexpectedWhitelistEntries,
  duplicateAssets,
  packaged,
  largestFiles: files.slice(0, 20),
  status: existsSync(distRoot) && missingPyodide.length === 0 && forbiddenFiles.length === 0 && unexpectedWhitelistEntries.length === 0 && packaged.every(item => item.missingPyodide.length === 0 && item.forbiddenFiles.length === 0) ? "PASS" : "FAIL",
};
writeFileSync(reportPath, `${JSON.stringify(result, null, 2)}\n`);
console.log(`PACKAGE_DIST_FILES=${result.distFiles}`);
console.log(`PACKAGE_DIST_BYTES=${result.distBytes}`);
console.log(`PYODIDE_REQUIRED=${requiredPyodide.length}`);
console.log(`PYODIDE_MISSING=${missingPyodide.length}`);
console.log(`FORBIDDEN_PACKAGE_FILES=${forbiddenFiles.length}`);
console.log(`DUPLICATE_ART_GROUPS=${duplicateAssets.length}`);
console.log(`PACKAGED_APP_ROOTS=${packaged.length}`);
console.log(`PACKAGED_FORBIDDEN_FILES=${packaged.reduce((sum, item) => sum + item.forbiddenFiles.length, 0)}`);
console.log(`PACKAGE_CONTENT=${result.status}`);
process.exitCode = result.status === "PASS" ? 0 : 1;
