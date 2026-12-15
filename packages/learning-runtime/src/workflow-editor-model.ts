import type { LabArgs, LabValue } from "./agent-types";
import type { WorkflowGraph, WorkflowNode } from "./workflow";

export interface WorkflowValidation { valid: boolean; errors: string[]; reachable: string[] }

function edges(node: WorkflowNode): string[] {
  switch (node.type) {
    case "condition": return [node.yes, node.no];
    case "loop": return [node.body, node.next];
    case "output": return [];
    default: return [node.next];
  }
}

export function validateWorkflowGraph(graph: WorkflowGraph): WorkflowValidation {
  const errors: string[] = [];
  const byId = new Map(graph.nodes.map(node => [node.id, node]));
  if (byId.size !== graph.nodes.length) errors.push("DUPLICATE_NODE");
  if (!byId.has(graph.start)) errors.push("START_NODE_MISSING");
  for (const node of graph.nodes) {
    if (node.type === "loop" && (!Number.isSafeInteger(node.iterations) || node.iterations < 0)) errors.push(`INVALID_ITERATIONS:${node.id}`);
    for (const target of edges(node)) if (!byId.has(target)) errors.push(`INVALID_EDGE:${node.id}->${target}`);
  }
  const reachable = new Set<string>();
  const visiting: string[] = [];
  const visit = (id: string): void => {
    const node = byId.get(id);
    if (visiting.includes(id)) {
      const cycle = visiting.slice(visiting.indexOf(id));
      if (!cycle.some(cycleId => byId.get(cycleId)?.type === "loop")) errors.push("UNBOUNDED_CYCLE");
      return;
    }
    if (!node || reachable.has(id)) return;
    visiting.push(id);
    reachable.add(id);
    for (const target of edges(node)) visit(target);
    visiting.pop();
  };
  if (byId.has(graph.start)) visit(graph.start);
  for (const node of graph.nodes) if (!reachable.has(node.id)) errors.push(`UNREACHABLE_NODE:${node.id}`);
  return { valid: errors.length === 0, errors: [...new Set(errors)], reachable: [...reachable] };
}

export function serializeWorkflow(graph: WorkflowGraph): string { return JSON.stringify(graph, null, 2); }
export function deserializeWorkflow(raw: string): WorkflowGraph {
  const parsed = JSON.parse(raw) as WorkflowGraph;
  const validation = validateWorkflowGraph(parsed);
  if (!validation.valid) throw new Error(`WORKFLOW_INVALID:${validation.errors.join(",")}`);
  return structuredClone(parsed);
}

export function createWorkflowTemplate(id: string): WorkflowGraph {
  const templates: Record<string, WorkflowGraph> = {
    WF01: { start: "start", nodes: [
      { id: "start", type: "start", next: "input" }, { id: "input", type: "input", next: "read" },
      { id: "read", type: "tool", toolId: "read_fixture", args: { fixture: "lantern" }, next: "out" }, { id: "out", type: "output" },
    ] },
    WF02: { start: "start", nodes: [
      { id: "start", type: "start", next: "sum" }, { id: "sum", type: "tool", toolId: "calculate", args: { values: [2, 3] }, next: "out" }, { id: "out", type: "output" },
    ] },
    WF03: { start: "start", nodes: [
      { id: "start", type: "start", next: "search" }, { id: "search", type: "tool", toolId: "search_fixture", args: { query: "lantern" }, next: "out" }, { id: "out", type: "output" },
    ] },
    WF04: { start: "start", nodes: [
      { id: "start", type: "start", next: "read" }, { id: "read", type: "tool", toolId: "read_fixture", args: { fixture: "lantern" }, next: "prompt" },
      { id: "prompt", type: "prompt", template: "{{value}}", next: "out" }, { id: "out", type: "output" },
    ] },
    WF05: { start: "start", nodes: [
      { id: "start", type: "start", next: "approval" }, { id: "approval", type: "approval", toolId: "write_artifact", next: "write" },
      { id: "write", type: "tool", toolId: "write_artifact", args: { name: "workflow-output", value: { $ref: "value" } }, next: "out" }, { id: "out", type: "output" },
    ] },
    WF06: { start: "start", nodes: [
      { id: "start", type: "start", next: "loop" }, { id: "loop", type: "loop", iterations: 2, body: "retry", next: "out" },
      { id: "retry", type: "prompt", template: "{{value}}", next: "loop" }, { id: "out", type: "output" },
    ] },
  };
  const graph = templates[id];
  if (!graph) throw new Error(`WORKFLOW_TEMPLATE_NOT_FOUND:${id}`);
  return structuredClone(graph);
}

export class WorkflowEditorModel {
  private readonly invalidConnections: string[] = [];
  constructor(public graph: WorkflowGraph) { this.graph = structuredClone(graph); }
  get validation(): WorkflowValidation {
    const result = validateWorkflowGraph(this.graph);
    return { ...result, errors: [...result.errors, ...this.invalidConnections] };
  }
  addNode(node: WorkflowNode): void {
    if (this.graph.nodes.some(item => item.id === node.id)) throw new Error("DUPLICATE_NODE");
    this.graph.nodes.push(structuredClone(node));
  }
  deleteNode(id: string): void {
    this.graph.nodes = this.graph.nodes.filter(node => node.id !== id);
    this.graph.nodes = this.graph.nodes.map(node => {
      if (node.type === "condition") return { ...node, yes: node.yes === id ? "" : node.yes, no: node.no === id ? "" : node.no };
      if (node.type === "loop") return { ...node, body: node.body === id ? "" : node.body, next: node.next === id ? "" : node.next };
      if (node.type === "output") return node;
      return { ...node, next: node.next === id ? "" : node.next } as WorkflowNode;
    });
  }
  connect(from: string, to: string, port: "next" | "yes" | "no" | "body" = "next"): void {
    const node = this.graph.nodes.find(item => item.id === from);
    if (!node || node.type === "output") { this.invalidConnections.push(`INVALID_EDGE:${from}->${to}`); return; }
    if (node.type === "condition") {
      if (port === "yes" || port === "no") { node[port] = to; return; }
      this.invalidConnections.push(`INVALID_PORT:${from}:${port}`);
      return;
    }
    if (node.type === "loop") {
      if (port === "body" || port === "next") { node[port] = to; return; }
      this.invalidConnections.push(`INVALID_PORT:${from}:${port}`);
      return;
    }
    if (port !== "next") { this.invalidConnections.push(`INVALID_PORT:${from}:${port}`); return; }
    node.next = to;
  }
  editNode(id: string, patch: Partial<WorkflowNode>): void {
    const index = this.graph.nodes.findIndex(node => node.id === id);
    if (index < 0) throw new Error("NODE_NOT_FOUND");
    this.graph.nodes[index] = { ...this.graph.nodes[index], ...structuredClone(patch) } as WorkflowNode;
  }

  autoLayout(columns = 4): WorkflowGraph {
    const safeColumns = Math.max(1, Math.floor(columns));
    this.graph.layout = Object.fromEntries(this.graph.nodes.map((node, index) => [node.id, {
      x: (index % safeColumns) * 260,
      y: Math.floor(index / safeColumns) * 150,
    }]));
    return structuredClone(this.graph);
  }
}

export type { LabArgs, LabValue };
