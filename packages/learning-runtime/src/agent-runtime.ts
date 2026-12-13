import { ToolContractError, ToolRegistry, toolErrorMessage } from "./tool-registry";
import { stepLimit, type AgentConfig, type AgentInput, type AgentResult, type AgentState,
  type LabArgs, type LabStatus } from "./agent-types";

interface ToolCall { toolId: string; args: LabArgs }

// SIMULATION: local rule-based model. Only public actions and observations enter the trace.
export class DeterministicMockModel {
  decide({ input, completedTools, value }: AgentState): ToolCall | null {
    if (!completedTools.length) {
      if ("fixture" in input) return { toolId: "read_fixture", args: { fixture: input.fixture } };
      if ("values" in input) return { toolId: "calculate", args: { values: input.values } };
      if ("query" in input) return { toolId: "search_fixture", args: { query: input.query } };
      throw new ToolContractError("unsupported_input");
    }
    if ("fields" in input && input.fields && !completedTools.includes("extract_fields"))
      return { toolId: "extract_fields", args: { fields: input.fields, value } };
    if (input.artifactName !== undefined && !completedTools.includes("write_artifact"))
      return { toolId: "write_artifact", args: { name: input.artifactName, value } };
    return null;
  }
}

export class AgentRuntime {
  constructor(private readonly registry = new ToolRegistry(), private readonly model = new DeterministicMockModel()) {}

  run(config: AgentConfig, input: AgentInput): Promise<AgentResult> {
    return this.resume({ input, completedTools: [], steps: 0, retries: 0, trace: [], artifacts: [],
      value: null, allowedTools: config.allowedTools, maxSteps: stepLimit(config.maxSteps) }, config);
  }

  async resume(checkpoint: AgentState, config: AgentConfig = {}): Promise<AgentResult> {
    const state = structuredClone(checkpoint);
    const result = (status: LabStatus, stoppedReason: string): AgentResult => ({
      status, stoppedReason, output: state.value, trace: state.trace, artifacts: state.artifacts, state,
    });
    if (state.terminal) return result(state.terminal.status, state.terminal.stoppedReason);
    if (config.allowedTools) state.allowedTools = config.allowedTools.filter(id => !state.allowedTools || state.allowedTools.includes(id));
    state.maxSteps = Math.min(state.maxSteps, stepLimit(config.maxSteps ?? state.maxSteps));
    const access = { allowedTools: state.allowedTools, approval: config.approval };
    const stop = (status: LabStatus, stoppedReason: string): AgentResult => {
      state.trace.push({ type: status === "completed" ? "completed" : "stopped", value: stoppedReason });
      if (status === "completed" || status === "failed") state.terminal = { status, stoppedReason };
      return result(status, stoppedReason);
    };

    for (;;) {
      try {
        const call = this.model.decide(state);
        state.trace.push(call
          ? { type: "model_decision", toolId: call.toolId, value: "SIMULATION: deterministic mock model" }
          : { type: "model_decision", value: "SIMULATION: deterministic mock model (finish)" });
        if (!call) return stop("completed", "completed");
        if (state.steps >= state.maxSteps) return stop("failed", "max_steps");
        if (config.interruptAfter !== undefined && state.steps >= config.interruptAfter) return stop("interrupted", "interrupted");
        const { toolId, args } = call;
        const def = this.registry.authorize(toolId, access);
        if (def.permissionLevel === "write") state.trace.push({ type: "approved", toolId });
        state.steps++;
        state.trace.push({ type: "tool_call", toolId, value: args });
        try {
          state.value = await this.registry.execute(toolId, args, access);
        } catch (err) {
          state.trace.push({ type: "tool_error", toolId, value: toolErrorMessage(err) });
          if (err instanceof ToolContractError || state.retries >= def.retryPolicy.maxRetries || state.steps >= state.maxSteps) throw err;
          state.retries++;
          state.trace.push({ type: "retry", toolId });
          continue;
        }
        state.trace.push({ type: "tool_result", toolId, value: state.value });
        state.completedTools.push(toolId);
        state.retries = 0;
        if (toolId === "write_artifact") state.artifacts.push({ name: String(args.name), value: args.value });
      } catch (err) {
        const reason = toolErrorMessage(err);
        return stop(err instanceof ToolContractError && reason === "approval_required" ? "awaiting_approval" : "failed", reason);
      }
    }
  }
}
