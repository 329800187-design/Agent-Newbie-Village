export type LabValue = null | string | number | boolean | LabValue[] | { [key: string]: LabValue };
export type LabArgs = Record<string, LabValue>;
export type ValueKind = "json" | "object" | "string" | "strings" | "numbers" | "number" | "boolean";
export interface ToolDefinition {
  toolId: string;
  name: string;
  description: string;
  inputSchema: Record<string, ValueKind>;
  outputSchema: { type: ValueKind };
  permissionLevel: "read" | "write";
  timeoutMs: number;
  retryPolicy: { maxRetries: number };
  executionHandler(args: LabArgs): LabValue | Promise<LabValue>;
}
export type ToolMetadata = Readonly<Omit<ToolDefinition, "executionHandler">>;
export interface ApprovalEvent { type: "approved"; toolId: string }
export interface ToolAccess { allowedTools?: readonly string[]; approval?: ApprovalEvent }
export interface AgentConfig extends ToolAccess {
  name?: string;
  role?: string;
  goal?: string;
  instructions?: string;
  inputSchema?: string[];
  outputSchema?: string[];
  tools?: string[];
  memoryScope?: "session" | "task" | "project";
  maxSteps?: number;
  timeoutMs?: number;
  retry?: number;
  failurePolicy?: "stop" | "continue";
  rejection?: { toolId: string };
  interruptAfter?: number;
}
export interface AgentInput {
  fixture?: string;
  fields?: string[];
  values?: number[];
  query?: string;
  artifactName?: string;
  task?: string;
  context?: LabValue;
}
export interface LabEvent {
  type: "model_decision" | "node" | "tool_call" | "tool_result" | "tool_error" | "retry" | "approved" | "stopped" | "completed";
  toolId?: string;
  nodeId?: string;
  value?: LabValue;
}
export type LabStatus = "completed" | "failed" | "interrupted" | "awaiting_approval";
export interface LabArtifact { name: string; value: LabValue }
export interface LabResult {
  status: LabStatus;
  stoppedReason: string;
  trace: LabEvent[];
  artifacts: LabArtifact[];
  output: LabValue;
}
export interface AgentState {
  terminal?: { status: "completed" | "failed"; stoppedReason: string };
  input: AgentInput;
  trace: LabEvent[];
  artifacts: LabArtifact[];
  completedTools: string[];
  steps: number;
  retries: number;
  value: LabValue;
  maxSteps: number;
  allowedTools?: readonly string[];
  config?: Pick<AgentConfig, "name" | "role" | "goal" | "instructions" | "inputSchema" | "outputSchema" | "tools" | "memoryScope" | "timeoutMs" | "retry" | "failurePolicy">;
}
export interface AgentResult extends LabResult { state: AgentState }
export function isRecord(value: unknown): value is LabArgs {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
export function stepLimit(value = 32): number {
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}
