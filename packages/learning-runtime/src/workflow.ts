import { canonicalJson } from "./canonical";
import { isRecord, stepLimit, type ApprovalEvent, type LabArgs, type LabResult, type LabStatus,
  type LabValue, type ToolAccess } from "./agent-types";
import { ToolContractError, ToolRegistry, toolErrorMessage } from "./tool-registry";

export type WorkflowNode = { id: string } & (
  | { type: "start" | "input"; next: string }
  | { type: "prompt"; template: string; next: string }
  | { type: "tool"; toolId: string; args: LabArgs; next: string }
  | { type: "condition"; equals: LabValue; yes: string; no: string }
  | { type: "loop"; iterations: number; body: string; next: string }
  | { type: "approval"; toolId: string; next: string }
  | { type: "validator"; required: string[]; next: string }
  | { type: "output" }
);
export interface WorkflowGraph { start: string; nodes: WorkflowNode[] }

export interface WorkflowConfig extends ToolAccess {
  maxSteps?: number;
  // Occurrences are one-based visits to this gate within a single run.
  approvals?: readonly (ApprovalEvent & { gateId: string; occurrence: number })[];
}

export interface WorkflowCheckpoint {
  readonly gateId: string;
  readonly toolId: string;
  readonly occurrence: number;
}
export interface WorkflowResult extends LabResult { checkpoint?: WorkflowCheckpoint }
type ApprovalInput = Pick<WorkflowConfig, "approval" | "approvals">;
type ContinueWorkflow = (input: ApprovalInput) => Promise<WorkflowResult>;

function bind(arg: LabValue, value: LabValue): LabValue {
  if (Array.isArray(arg)) return arg.map(item => bind(item, value));
  if (!isRecord(arg)) return arg;
  if (Object.keys(arg).length === 1 && arg.$ref === "value") return value;
  return Object.fromEntries(Object.entries(arg).map(([k, v]) => [k, bind(v, value)]));
}

export class WorkflowRuntime {
  readonly #waiting = new WeakMap<WorkflowCheckpoint, ContinueWorkflow>();

  async resume(checkpoint: WorkflowCheckpoint, input: ApprovalInput): Promise<WorkflowResult> {
    const proceed = this.#waiting.get(checkpoint);
    if (!proceed) throw new Error("invalid_checkpoint");
    this.#waiting.delete(checkpoint);
    return proceed(input);
  }

  constructor(private readonly registry = new ToolRegistry()) {}

  async run(graph: WorkflowGraph, input: LabValue, config: WorkflowConfig = {}): Promise<WorkflowResult> {
    // A suspended run owns its graph, policy and original input.
    graph = structuredClone(graph);
    input = structuredClone(input);
    config = structuredClone(config);
    const nodes = new Map(graph.nodes.map(n => [n.id, n]));
    const loops = new Map<string, number>();
    let nodeId = graph.start;
    let value = structuredClone(input);
    let approval = config.approval;
    const scoped = [...(config.approvals ?? [])];
    const gateVisits = new Map<string, number>();
    const grants: ApprovalEvent[] = [];
    const trace: LabResult["trace"] = [];
    const artifacts: LabResult["artifacts"] = [];
    const stop = (status: LabStatus, stoppedReason: string): LabResult => {
      trace.push({ type: status === "completed" ? "completed" : "stopped", nodeId, value: stoppedReason });
      return { status, stoppedReason, output: value, trace, artifacts };
    };
    if (nodes.size !== graph.nodes.length) return stop("failed", "duplicate_node");
    let remaining = stepLimit(config.maxSteps);
    const takeApproval = (gate: WorkflowCheckpoint) => {
      const found = scoped.find(event => event.gateId === gate.gateId && event.occurrence === gate.occurrence &&
        event.type === "approved" && event.toolId === gate.toolId);
      if (found) return found;
      if (approval?.type !== "approved" || approval.toolId !== gate.toolId) return;
      const grant = approval;
      approval = undefined;
      return grant;
    };
    const pause = (toolId: string, occurrence: number): WorkflowResult => {
      const checkpoint = Object.freeze({ gateId: nodeId, toolId, occurrence });
      this.#waiting.set(checkpoint, extra => {
        const next = structuredClone(extra);
        if (next.approval) approval = next.approval;
        scoped.push(...(next.approvals ?? []));
        return advance(true);
      });
      return { ...structuredClone(stop("awaiting_approval", "approval_required")), checkpoint };
    };
    const advance = async (atWaitingNode: boolean): Promise<WorkflowResult> => {
      while (atWaitingNode || remaining > 0) {
        const node = nodes.get(nodeId);
        if (!node) return stop("failed", "missing_node");
        const resumed = atWaitingNode;
        atWaitingNode = false;
        if (!resumed) {
          remaining--;
          trace.push({ type: "node", nodeId });
        }
        switch (node.type) {
          case "start": break;
          case "input": value = structuredClone(input); break;
          case "prompt": {
            const content = typeof value === "string" ? value : canonicalJson(value);
            value = node.template.replaceAll("{{value}}", () => content);
            break;
          }
          case "condition":
            nodeId = canonicalJson(value) === canonicalJson(node.equals) ? node.yes : node.no;
            continue;
          case "loop": {
            if (!Number.isSafeInteger(node.iterations) || node.iterations < 0) return stop("failed", "invalid_iterations");
            const count = loops.get(nodeId) ?? 0;
            if (count < node.iterations) {
              loops.set(nodeId, count + 1);
              nodeId = node.body;
              continue;
            }
            loops.delete(nodeId);
            break;
          }
          case "approval": {
            const occurrence = (gateVisits.get(nodeId) ?? 0) + 1;
            const grant = takeApproval({ gateId: nodeId, toolId: node.toolId, occurrence });
            if (!grant) return pause(node.toolId, occurrence);
            gateVisits.set(nodeId, occurrence);
            grants.push(grant);
            trace.push({ type: "approved", toolId: node.toolId, nodeId });
            break;
          }
          case "tool": {
            const toolId = node.toolId;
            // A write reached without an explicit gate can also be approved at its waiting node.
            if (resumed) {
              const occurrence = (gateVisits.get(nodeId) ?? 0) + 1;
              const grant = takeApproval({ gateId: nodeId, toolId, occurrence });
              if (!grant) return pause(toolId, occurrence);
              gateVisits.set(nodeId, occurrence);
              grants.push(grant);
              trace.push({ type: "approved", toolId, nodeId });
            }
            const grantIndex = grants.findIndex(grant => grant.toolId === toolId);
            const access = { allowedTools: config.allowedTools, approval: grants[grantIndex] };
            try {
              const metadata = this.registry.authorize(toolId, access);
              if (metadata.permissionLevel === "write") grants.splice(grantIndex, 1);
              const args = Object.fromEntries(Object.entries(node.args).map(([key, arg]) => [key, bind(arg, value)]));
              trace.push({ type: "tool_call", toolId, nodeId, value: args });
              value = await this.registry.execute(toolId, args, access);
              trace.push({ type: "tool_result", toolId, nodeId, value });
              if (toolId === "write_artifact") artifacts.push({ name: String(args.name), value: args.value });
            } catch (err) {
              const reason = toolErrorMessage(err);
              trace.push({ type: "tool_error", nodeId, toolId, value: reason });
              if (err instanceof ToolContractError && reason === "approval_required")
                return pause(toolId, (gateVisits.get(nodeId) ?? 0) + 1);
              return stop("failed", reason);
            }
            break;
          }
          case "validator": {
            const record = value;
            if (!isRecord(record) || !node.required.every(key => Object.hasOwn(record, key))) return stop("failed", "validation_failed");
            break;
          }
          case "output": return stop("completed", "completed");
          default: return stop("failed", "unknown_node");
        }
        nodeId = node.next;
      }
      return stop("failed", "max_steps");
    };
    return advance(false);
  }
}
