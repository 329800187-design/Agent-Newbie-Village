import { app, BrowserWindow, dialog, Menu, Notification, shell, ipcMain } from "electron";
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import http from "node:http";

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(process.env.AGENT_VILLAGE_PROJECT_ROOT || join(__dirname, "../.."));
const packageMetadata = (() => { try { return JSON.parse(readFileSync(join(projectRoot, "package.json"), "utf8")); } catch { return {}; } })();
const host = "127.0.0.1";
const stablePort = 4173;
const requestedPort = Number(process.env.AGENT_VILLAGE_DESKTOP_PORT || stablePort);
const maxImportBytes = 8 * 1024 * 1024;
const maxBackupBytes = 32 * 1024 * 1024;
app.setName("Agent新手村");
app.setAppUserModelId("com.agentvillage.desktop");
const singleInstance = app.requestSingleInstanceLock();

let mainWindow;
let serverProcess;
let serverPort;
let quitting = false;
let desktopStatePath;
const approvedPaths = new Map();

function log(message) {
  if (!desktopStatePath) return;
  try { appendFileSync(join(dirname(desktopStatePath), "desktop.log"), `${new Date().toISOString()} ${message}\n`, "utf8"); } catch { /* diagnostics must not block the product */ }
}

function readState() {
  try { return JSON.parse(readFileSync(desktopStatePath, "utf8")); } catch { return {}; }
}

function writeState(next) {
  mkdirSync(dirname(desktopStatePath), { recursive: true });
  writeFileSync(desktopStatePath, `${JSON.stringify(next, null, 2)}\n`, "utf8");
}

function backupDirectory() {
  return join(app.getPath("userData"), "backups");
}

function atomicWrite(path, content) {
  const directory = dirname(path);
  mkdirSync(directory, { recursive: true });
  const temporary = join(directory, `.${randomUUID()}.tmp`);
  writeFileSync(temporary, content, { encoding: "utf8", mode: 0o600 });
  renameSync(temporary, path);
}

function byteLength(value) {
  return Buffer.byteLength(String(value ?? ""), "utf8");
}

function assertTextSize(value, maxBytes, code) {
  if (byteLength(value) > maxBytes) throw new Error(code);
}

function listBackups() {
  const directory = backupDirectory();
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { withFileTypes: true })
    .filter(entry => entry.isFile() && entry.name.endsWith(".json"))
    .map(entry => {
      const path = join(directory, entry.name);
      const stat = statSync(path);
      return { name: entry.name, path, bytes: stat.size, updatedAt: stat.mtime.toISOString() };
    })
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
}

function validBounds(value) {
  if (!value || typeof value !== "object") return undefined;
  const fields = ["x", "y", "width", "height"];
  if (!fields.every(field => Number.isFinite(Number(value[field])))) return undefined;
  const width = Math.max(1024, Math.min(3840, Number(value.width)));
  const height = Math.max(700, Math.min(2400, Number(value.height)));
  return { x: Number(value.x), y: Number(value.y), width, height };
}

function portIsFree(port) {
  return new Promise(resolvePort => {
    const probe = createServer();
    const done = value => { probe.removeAllListeners(); resolvePort(value); };
    probe.once("error", () => done(false));
    probe.listen(port, host, () => probe.close(() => done(true)));
  });
}

function requestProduct(url) {
  return new Promise(resolveRequest => {
    let body = "";
    const request = http.get(url, response => {
      response.setEncoding("utf8");
      response.on("data", chunk => { body += chunk; });
      response.on("end", () => resolveRequest({
        statusCode: response.statusCode,
        product: response.headers["x-agent-village-server"] === "phase34-offline"
          && response.headers["x-agent-village-product"] === "agent-village-phase32"
          && body.includes("Agent 新手村"),
      }));
    });
    request.setTimeout(800, () => { request.destroy(); resolveRequest({ statusCode: 0, product: false }); });
    request.on("error", () => resolveRequest({ statusCode: 0, product: false }));
  });
}

async function waitForServer(url, timeoutMs = 30_000) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    if (serverProcess?.exitCode !== null) throw new Error(`LOCAL_SERVER_EXITED:${serverProcess.exitCode}`);
    const response = await requestProduct(url);
    if (response.product) return;
    await new Promise(resolveSleep => setTimeout(resolveSleep, 120));
  }
  throw new Error("LOCAL_SERVER_TIMEOUT");
}

function runtimeRoot() {
  return app.isPackaged ? app.getAppPath() : projectRoot;
}

async function startLocalServer() {
  const port = requestedPort || stablePort;
  if (!(await portIsFree(port))) throw new Error(`PORT_IN_USE:${port}; 请关闭占用端口的软件，或显式设置 AGENT_VILLAGE_DESKTOP_PORT`);
  const root = runtimeRoot();
  const script = join(root, "tools/serve-dist.mjs");
  if (!existsSync(script) || !existsSync(join(root, "dist/learner/index.html"))) throw new Error("DESKTOP_BUNDLE_MISSING:dist/learner or tools/serve-dist.mjs");
  const logPath = join(app.getPath("userData"), "desktop-server.log");
  mkdirSync(dirname(logPath), { recursive: true });
  const logFd = appendFileSync(logPath, `\n--- start ${new Date().toISOString()} ---\n`, "utf8");
  void logFd;
  serverProcess = spawn(process.execPath, [script, "--host", host, "--port", String(port)], {
    cwd: root,
    env: { ...process.env, ELECTRON_RUN_AS_NODE: "1", AGENT_VILLAGE_DESKTOP: "YES", LEARNER_AUTO_OPEN: "NO" },
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });
  serverProcess.stdout?.on("data", value => log(`server ${String(value).trim()}`));
  serverProcess.stderr?.on("data", value => log(`server-error ${String(value).trim()}`));
  serverProcess.once("error", error => log(`server-spawn-error ${error.message}`));
  serverProcess.once("exit", (code, signal) => log(`server-exit code=${code} signal=${signal ?? ""}`));
  serverPort = port;
  const url = `http://${host}:${port}/?desktop=1`;
  await waitForServer(`http://${host}:${port}/`);
  return url;
}

async function stopLocalServer() {
  const child = serverProcess;
  serverProcess = undefined;
  if (!child || child.exitCode !== null) return;
  if (process.platform === "win32") {
    spawn("taskkill", ["/PID", String(child.pid), "/T", "/F"], { windowsHide: true, stdio: "ignore" });
  } else {
    child.kill("SIGTERM");
  }
  await new Promise(resolveStop => {
    const timer = setTimeout(() => { try { child.kill("SIGKILL"); } catch {} resolveStop(); }, 2500);
    child.once("exit", () => { clearTimeout(timer); resolveStop(); });
  });
}

function tokenForPath(path, kind) {
  const token = `${kind}:${randomUUID()}`;
  approvedPaths.set(token, { path, kind, createdAt: Date.now() });
  return token;
}

function pathFromToken(token, kind) {
  const record = approvedPaths.get(String(token));
  if (!record || record.kind !== kind || Date.now() - record.createdAt > 30 * 60_000) throw new Error("USER_PATH_AUTHORIZATION_REQUIRED");
  return record.path;
}

function installIpc() {
  ipcMain.handle("desktop:app-info", () => ({
    name: "Agent 新手村",
    version: app.getVersion(),
    productVersion: packageMetadata.productVersion || app.getVersion(),
    platform: process.platform,
    arch: process.arch,
    packaged: app.isPackaged,
    userData: app.getPath("userData"),
    appData: app.getPath("appData"),
    backupDirectory: backupDirectory(),
    url: serverPort ? `http://${host}:${serverPort}/` : undefined,
  }));
  ipcMain.handle("desktop:choose-file", async (_event, options = {}) => {
    const result = await dialog.showOpenDialog(mainWindow, { properties: ["openFile"], title: options.title || "选择文件", filters: options.filters || [{ name: "所有文件", extensions: ["*.*"] }] });
    if (result.canceled || !result.filePaths[0]) return { canceled: true };
    const path = result.filePaths[0];
    return { canceled: false, path, token: tokenForPath(path, "file") };
  });
  ipcMain.handle("desktop:choose-directory", async (_event, options = {}) => {
    const result = await dialog.showOpenDialog(mainWindow, { properties: ["openDirectory", "createDirectory"], title: options.title || "选择项目文件夹" });
    if (result.canceled || !result.filePaths[0]) return { canceled: true };
    const path = result.filePaths[0];
    return { canceled: false, path, token: tokenForPath(path, "directory") };
  });
  ipcMain.handle("desktop:read-selected-file", async (_event, { token }) => {
    const path = pathFromToken(token, "file");
    const stat = statSync(path);
    if (!stat.isFile() || stat.size > maxImportBytes) throw new Error("SELECTED_FILE_TOO_LARGE");
    return { path, content: readFileSync(path, "utf8") };
  });
  ipcMain.handle("desktop:save-text", async (_event, payload = {}) => {
    assertTextSize(payload.content, maxBackupBytes, "EXPORT_TOO_LARGE");
    const result = await dialog.showSaveDialog(mainWindow, { title: payload.title || "保存文件", defaultPath: payload.suggestedName || "作品.txt", filters: payload.filters || [{ name: "文本文件", extensions: ["txt"] }] });
    if (result.canceled || !result.filePath) return { canceled: true };
    atomicWrite(result.filePath, String(payload.content ?? ""));
    return { canceled: false, path: result.filePath };
  });
  ipcMain.handle("desktop:write-latest-backup", async (_event, payload = {}) => {
    const content = String(payload.content ?? "");
    assertTextSize(content, maxBackupBytes, "BACKUP_TOO_LARGE");
    const path = join(backupDirectory(), "latest.json");
    atomicWrite(path, content);
    return { path, bytes: byteLength(content), updatedAt: new Date().toISOString() };
  });
  ipcMain.handle("desktop:list-backups", () => listBackups());
  ipcMain.handle("desktop:open-backup-directory", async () => {
    const path = backupDirectory();
    mkdirSync(path, { recursive: true });
    const error = await shell.openPath(path);
    if (error) throw new Error(error);
    return { path };
  });
  ipcMain.handle("desktop:open-selected-directory", async (_event, { token }) => {
    const path = pathFromToken(token, "directory");
    const error = await shell.openPath(path);
    if (error) throw new Error(error);
    return { path };
  });
  ipcMain.handle("desktop:notify", (_event, payload = {}) => {
    if (!Notification.isSupported()) return { supported: false };
    new Notification({ title: String(payload.title || "Agent 新手村"), body: String(payload.body || "有新的学习进度") }).show();
    return { supported: true };
  });
  ipcMain.handle("desktop:request-quit", () => { app.quit(); return { accepted: true }; });
  ipcMain.handle("desktop:window-bounds", () => mainWindow?.getBounds());
  ipcMain.handle("desktop:save-window-bounds", (_event, bounds) => { const state = readState(); state.windowBounds = validBounds(bounds); writeState(state); return state.windowBounds; });
  ipcMain.handle("desktop:open-settings", () => { mainWindow?.webContents.send("desktop:menu-action", "settings"); return { accepted: true }; });
}

function createMenu() {
  const template = [
    { label: "Agent 新手村", submenu: [
      { role: "about", label: "关于 Agent 新手村" },
      { type: "separator" },
      { label: "设置", click: () => mainWindow?.webContents.send("desktop:menu-action", "settings") },
      { type: "separator" },
      { role: "quit", label: "退出 Agent 新手村" },
    ] },
    { label: "文件", submenu: [
      { label: "选择项目文件夹…", click: () => mainWindow?.webContents.send("desktop:menu-action", "choose-project") },
      { label: "导入学习存档…", click: () => mainWindow?.webContents.send("desktop:menu-action", "import-backup") },
      { label: "导出学习存档…", click: () => mainWindow?.webContents.send("desktop:menu-action", "export-backup") },
      { type: "separator" },
      { role: "close", label: "关闭窗口" },
    ] },
    { label: "学习", submenu: [
      { label: "继续当前路线", click: () => mainWindow?.webContents.send("desktop:menu-action", "continue-learning") },
      { label: "打开实训工作台", click: () => mainWindow?.webContents.send("desktop:menu-action", "open-labs") },
    ] },
    { label: "窗口", submenu: [{ role: "minimize", label: "最小化" }, { role: "togglefullscreen", label: "切换全屏" }] },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

async function createWindow(url) {
  const state = readState();
  const windowBounds = validBounds(state.windowBounds) ?? { width: 1440, height: 900 };
  mainWindow = new BrowserWindow({
    ...windowBounds,
    minWidth: 1024,
    minHeight: 700,
    title: "Agent 新手村",
    backgroundColor: "#08111d",
    webPreferences: {
      preload: join(__dirname, "preload.cjs"),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
      spellcheck: true,
    },
  });
  mainWindow.on("close", () => { writeState({ ...readState(), windowBounds: mainWindow.getBounds() }); });
  mainWindow.on("closed", () => { mainWindow = undefined; });
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  mainWindow.webContents.on("will-navigate", event => event.preventDefault());
  mainWindow.webContents.on("will-attach-webview", event => event.preventDefault());
  mainWindow.webContents.session.setPermissionRequestHandler((_webContents, _permission, callback) => callback(false));
  mainWindow.webContents.session.setPermissionCheckHandler(() => false);
  await mainWindow.loadURL(url);
  createMenu();
}

async function shutdown() {
  await stopLocalServer();
}

if (!singleInstance) {
  app.quit();
} else {
  app.on("second-instance", () => { if (mainWindow) { if (mainWindow.isMinimized()) mainWindow.restore(); mainWindow.focus(); } });
  app.whenReady().then(async () => {
    desktopStatePath = join(app.getPath("userData"), "desktop-state.json");
    installIpc();
    try {
      const url = await startLocalServer();
      await createWindow(url);
      app.on("activate", async () => { if (!mainWindow) await createWindow(url); });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      log(`startup-error ${message}`);
      await dialog.showMessageBox({ type: "error", title: "Agent 新手村无法启动", message: "本地学习环境没有成功启动。", detail: message });
      app.quit();
    }
  });
  app.on("before-quit", event => {
    if (quitting) return;
    event.preventDefault();
    quitting = true;
    void shutdown().finally(() => app.quit());
  });
}
