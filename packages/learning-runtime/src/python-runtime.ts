import {
  makePythonWorkerRequest,
  type PythonExecutionMode,
  type PythonExecutionStatus,
  type PythonTraceEvent,
  type PythonWorkerLike,
  type PythonWorkerRequest,
  type PythonWorkerResponse,
  type PythonWorkerResult,
  type PythonResourceLimits,
  DEFAULT_PYTHON_RESOURCE_LIMITS,
  resolvePythonResourceLimits,
  validatePythonFiles,
} from "./python-worker";

export type {
  PythonExecutionMode,
  PythonExecutionStatus,
  PythonTraceEvent,
  PythonWorkerLike,
  PythonWorkerRequest,
  PythonWorkerResponse,
  PythonWorkerResult,
  PythonResourceLimits,
};

export interface PythonExecutionRequest {
  code: string;
  input?: Record<string, unknown>;
  timeoutMs?: number;
  files?: Record<string, string>;
  maxOutputBytes?: number;
  maxStderrBytes?: number;
  maxFiles?: number;
  maxFileBytes?: number;
  maxTotalFileBytes?: number;
}

export interface PythonExecutionResult extends PythonWorkerResult {
  requestId: string;
}

export interface PythonRuntimeOptions {
  mode?: PythonExecutionMode;
  defaultTimeoutMs?: number;
  workerFactory?: () => PythonWorkerLike;
}

interface ActiveWorkerRun {
  requestId: string;
  worker: PythonWorkerLike;
  resolve: (result: PythonExecutionResult) => void;
  timer?: ReturnType<typeof setTimeout>;
}

const PYODIDE_INITIALIZATION_TIMEOUT_MS = 60_000;

export class PythonRuntime {
  private readonly mode: PythonExecutionMode;
  private readonly defaultTimeoutMs: number;
  private readonly workerFactory?: () => PythonWorkerLike;
  private readonly sessionId = globalThis.crypto?.randomUUID?.() ?? String(Date.now()) + "-" + Math.random().toString(16).slice(2);
  private sequence = 0;
  private active?: ActiveWorkerRun;

  constructor(options: PythonRuntimeOptions = {}) {
    this.mode = options.mode ?? "TRACE_SIMULATION";
    this.defaultTimeoutMs = options.defaultTimeoutMs ?? 1000;
    this.workerFactory = options.workerFactory;
  }

  async execute(request: PythonExecutionRequest): Promise<PythonExecutionResult> {
    const requestId = "python-" + this.sessionId + "-" + ++this.sequence;
    const timeoutMs = request.timeoutMs ?? this.defaultTimeoutMs;
    const limits = resolvePythonResourceLimits({
      ...DEFAULT_PYTHON_RESOURCE_LIMITS,
      maxOutputBytes: request.maxOutputBytes ?? DEFAULT_PYTHON_RESOURCE_LIMITS.maxOutputBytes,
      maxStderrBytes: request.maxStderrBytes ?? DEFAULT_PYTHON_RESOURCE_LIMITS.maxStderrBytes,
      maxFiles: request.maxFiles ?? DEFAULT_PYTHON_RESOURCE_LIMITS.maxFiles,
      maxFileBytes: request.maxFileBytes ?? DEFAULT_PYTHON_RESOURCE_LIMITS.maxFileBytes,
      maxTotalFileBytes: request.maxTotalFileBytes ?? DEFAULT_PYTHON_RESOURCE_LIMITS.maxTotalFileBytes,
    });
    const filePolicy = validatePythonFiles(request.files ?? {}, limits);
    if (filePolicy) return { requestId, ...filePolicy };
    if (this.mode === "TRACE_SIMULATION") {
      return { requestId, ...simulatePython(request.code, request.input ?? {}, timeoutMs, limits) };
    }
    if (this.active) void this.terminate();
    if (!this.workerFactory) {
      return {
        requestId,
        mode: "TRACE_SIMULATION",
        status: "error",
        stdout: "",
        stderr: "PYODIDE_RUNTIME_NOT_BUNDLED",
        trace: [{ kind: "POLICY", message: "PYODIDE_NOT_VERIFIED: PYODIDE_RUNTIME_NOT_BUNDLED" }],
      };
    }
    return this.executeInWorker(requestId, request.code, request.input ?? {}, timeoutMs, request.files ?? {}, limits);
  }

  async terminate(): Promise<void> {
    const active = this.active;
    if (!active) return;
    clearTimeout(active.timer);
    this.active = undefined;
    active.worker.terminate();
    active.resolve({
      requestId: active.requestId,
      mode: "PYODIDE",
      status: "terminated",
      stdout: "",
      stderr: "TERMINATED",
      trace: [{ kind: "POLICY", message: "TERMINATED" }],
    });
  }

  /** Terminate the active worker and reset request state for a clean run. */
  async reset(): Promise<void> {
    await this.terminate();
  }

  private executeInWorker(
    requestId: string,
    code: string,
    input: Record<string, unknown>,
    timeoutMs: number,
    files: Record<string, string>,
    limits: PythonResourceLimits,
  ): Promise<PythonExecutionResult> {
    const worker = this.workerFactory!();
    return new Promise((resolve) => {
      let initializationTimer: ReturnType<typeof setTimeout> | undefined;
      const finish = (result: PythonExecutionResult): void => {
        const active = this.active;
        if (!active || active.requestId !== requestId) return;
        if (active.timer) clearTimeout(active.timer);
        if (initializationTimer) clearTimeout(initializationTimer);
        this.active = undefined;
        worker.terminate();
        resolve(result);
      };
      const startExecution = (): void => {
        const active = this.active;
        if (!active || active.requestId !== requestId) return;
        if (initializationTimer) clearTimeout(initializationTimer);
        active.timer = setTimeout(() => finish({
          requestId,
          mode: "PYODIDE",
          status: "timeout",
          stdout: "",
          stderr: "TIMEOUT",
          trace: [{ kind: "POLICY", message: "TIMEOUT" }],
        }), timeoutMs);
        try {
          worker.postMessage(makePythonWorkerRequest(requestId, code, input, timeoutMs, files, limits.maxOutputBytes, limits));
        } catch (error) {
          finish({
            requestId,
            mode: "PYODIDE",
            status: "error",
            stdout: "",
            stderr: error instanceof Error ? error.message : String(error),
            trace: [{ kind: "ERROR", message: error instanceof Error ? error.message : String(error) }],
          });
        }
      };
      this.active = { requestId, worker, resolve };
      worker.onmessage = (event) => {
        const message = event.data as PythonWorkerResponse;
        if (message.type !== "result" || message.requestId !== requestId) return;
        finish({ requestId, ...message.result });
      };
      worker.onerror = (event) => {
        finish({
          requestId,
          mode: "PYODIDE",
          status: "error",
          stdout: "",
          stderr: event.message || "PYODIDE_WORKER_ERROR",
          trace: [{ kind: "ERROR", message: event.message || "PYODIDE_WORKER_ERROR" }],
        });
      };
      if (worker.ready) {
        initializationTimer = setTimeout(() => finish({
          requestId,
          mode: "PYODIDE",
          status: "error",
          stdout: "",
          stderr: "PYODIDE_INITIALIZATION_TIMEOUT",
          trace: [{ kind: "POLICY", message: "PYODIDE_INITIALIZATION_TIMEOUT" }],
        }), PYODIDE_INITIALIZATION_TIMEOUT_MS);
        void worker.ready.then(startExecution).catch(error => finish({
          requestId,
          mode: "PYODIDE",
          status: "error",
          stdout: "",
          stderr: error instanceof Error ? error.message : String(error),
          trace: [{ kind: "ERROR", message: error instanceof Error ? error.message : String(error) }],
        }));
      } else {
        startExecution();
      }
    });
  }
}

function simulatePython(code: string, input: Record<string, unknown>, timeoutMs: number, limits: PythonResourceLimits): PythonWorkerResult {
  const trace: PythonTraceEvent[] = [{ kind: "SIMULATION", message: "TRACE_SIMULATION: no Python interpreter was invoked" }];
  const source = code.replaceAll("\r\n", "\n");
  const hasUnsupportedControlFlow = /^\s*(if|elif|else|for|def|try|except|while)\b/um.test(source);
  const firstSubstantiveLine = source.split("\n").find((line) => line.trim() && !line.trim().startsWith("#"))?.trimEnd() ?? "";
  const standaloneRunaway = firstSubstantiveLine === firstSubstantiveLine.trimStart()
    && /^while\s+(?:True|1)\s*:/u.test(firstSubstantiveLine);
  if (standaloneRunaway) {
    trace.push({ kind: "POLICY", message: `TIMEOUT after ${timeoutMs}ms` });
    return { mode: "TRACE_SIMULATION", status: "timeout", stdout: "", stderr: "TIMEOUT", trace };
  }
  if (hasUnsupportedControlFlow) return runtimeError(trace, "TRACE_SIMULATION_UNSUPPORTED_CONTROL_FLOW");
  if (/\b(open|Path)\s*\(/u.test(source)) return policyError(trace, "HOST_FILE_ACCESS_DISABLED");
  if (/\b(import|from)\s+(requests|urllib|socket|httpx)\b/u.test(source)) return policyError(trace, "NETWORK_DISABLED");
  if (/\b(pip|micropip|subprocess)\b|\binstall\s*\(/u.test(source)) return policyError(trace, "PACKAGE_INSTALL_DISABLED");
  if (!balanced(source)) return runtimeError(trace, "SyntaxError: unbalanced delimiters");
  const raiseMatch = source.match(/\braise\s+\w+\(["']([^"']*)["']\)/u);
  if (raiseMatch) return runtimeError(trace, raiseMatch[1]);

  const values: Record<string, unknown> = { ...input };
  const stdout: string[] = [];
  const lines = source.split("\n");
  for (const [index, rawLine] of lines.entries()) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    trace.push({ kind: "TRACE", message: `simulated line ${index + 1}`, line: index + 1 });
    const assignment = line.match(/^([A-Za-z_]\w*)\s*=\s*(.+)$/u);
    if (assignment && !line.includes("==")) {
      values[assignment[1]] = evaluateExpression(assignment[2], values);
      continue;
    }
    const printMatch = line.match(/^print\((.*)\)\s*$/u);
    if (printMatch) {
      const printed = formatValue(evaluateExpression(printMatch[1], values));
      const next = stdout.join("\n") + (stdout.length ? "\n" : "") + printed + "\n";
      if (new TextEncoder().encode(next).length > limits.maxOutputBytes) return policyError(trace, "OUTPUT_TOO_LARGE");
      stdout.push(printed);
      continue;
    }
    if (/^(def|for|if|else:|elif|return\b|try:|except\b)/u.test(line)) continue;
    if (!/^[A-Za-z_]\w*\s*\(/u.test(line)) return runtimeError(trace, `TraceSimulation cannot model line ${index + 1}`);
  }
  return { mode: "TRACE_SIMULATION", status: "ok", stdout: stdout.length ? `${stdout.join("\n")}\n` : "", stderr: "", trace };
}

function policyError(trace: PythonTraceEvent[], code: string): PythonWorkerResult {
  trace.push({ kind: "POLICY", message: code });
  return { mode: "TRACE_SIMULATION", status: "error", stdout: "", stderr: code, trace };
}

function runtimeError(trace: PythonTraceEvent[], message: string): PythonWorkerResult {
  trace.push({ kind: "ERROR", message });
  return { mode: "TRACE_SIMULATION", status: "error", stdout: "", stderr: message, trace };
}

function balanced(source: string): boolean {
  const pairs: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
  const stack: string[] = [];
  for (const character of source) {
    if ("([{\"'".includes(character)) stack.push(character);
    if (")]}'\"".includes(character)) {
      const expected = pairs[character];
      const previous = stack.pop();
      if (character === "'" || character === '"') continue;
      if (previous !== expected) return false;
    }
  }
  return stack.length === 0;
}

function evaluateExpression(expression: string, values: Record<string, unknown>): unknown {
  const trimmed = expression.trim();
  if ((trimmed.startsWith('"') && trimmed.endsWith('"')) || (trimmed.startsWith("'") && trimmed.endsWith("'"))) return trimmed.slice(1, -1);
  if (/^-?\d+(?:\.\d+)?$/u.test(trimmed)) return Number(trimmed);
  if (trimmed in values) return values[trimmed];
  const lenMatch = trimmed.match(/^len\((.+)\)$/u);
  if (lenMatch) {
    const value = evaluateExpression(lenMatch[1], values);
    return typeof value === "string" || Array.isArray(value) ? value.length : 0;
  }
  if ((trimmed.startsWith("[") && trimmed.endsWith("]")) || (trimmed.startsWith("{") && trimmed.endsWith("}"))) {
    try { return JSON.parse(trimmed.replaceAll("'", '"')); } catch { return trimmed; }
  }
  const arithmetic = trimmed.match(/^(-?\d+(?:\.\d+)?)\s*([+\-*/])\s*(-?\d+(?:\.\d+)?)$/u);
  if (arithmetic) {
    const left = Number(arithmetic[1]);
    const right = Number(arithmetic[3]);
    if (arithmetic[2] === "+") return left + right;
    if (arithmetic[2] === "-") return left - right;
    if (arithmetic[2] === "*") return left * right;
    return right === 0 ? 0 : left / right;
  }
  return trimmed;
}

function formatValue(value: unknown): string {
  if (typeof value === "string") return value;
  if (value === undefined) return "None";
  return JSON.stringify(value);
}
