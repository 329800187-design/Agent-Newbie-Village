import type { LabValue } from "./agent-types";
import type { PrototypeRepository } from "./indexeddb-storage";

export interface HarnessStep {
  stepId: string;
  run(input: LabValue): LabValue | Promise<LabValue>;
}

export interface HarnessEvent {
  stepId: string;
  status: "completed" | "failed";
  input: LabValue;
  output?: LabValue;
  error?: string;
}

export interface HarnessCheckpoint {
  runId: string;
  nextIndex: number;
  value: LabValue;
  trace: HarnessEvent[];
}

export interface HarnessResult {
  status: "completed" | "interrupted" | "failed";
  output: LabValue;
  trace: HarnessEvent[];
  checkpoint?: HarnessCheckpoint;
}

export class HarnessRuntime {
  constructor(private readonly repository: PrototypeRepository) {}

  async run(runId: string, steps: readonly HarnessStep[], input: LabValue, options: { interruptAfter?: number; maxSteps?: number } = {}): Promise<HarnessResult> {
    return this.advance(runId, steps, input, 0, [], options);
  }

  async loadCheckpoint(runId: string): Promise<HarnessCheckpoint | undefined> {
    return await this.repository.get(`checkpoint/${runId}`) as unknown as HarnessCheckpoint | undefined;
  }

  async resume(runId: string, steps: readonly HarnessStep[], checkpoint?: HarnessCheckpoint, options: { maxSteps?: number } = {}): Promise<HarnessResult> {
    const saved = await this.loadCheckpoint(runId);
    if (!saved) throw new Error("CHECKPOINT_NOT_FOUND");
    const effective = checkpoint ?? saved;
    if (effective.runId !== runId) throw new Error("CHECKPOINT_RUN_MISMATCH");
    return this.advance(runId, steps, effective.value, effective.nextIndex, effective.trace, options);
  }

  private async advance(runId: string, steps: readonly HarnessStep[], initial: LabValue, start: number, existingTrace: HarnessEvent[], options: { interruptAfter?: number; maxSteps?: number }): Promise<HarnessResult> {
    let value = structuredClone(initial);
    const trace = structuredClone(existingTrace);
    const maxSteps = Number.isSafeInteger(options.maxSteps) && (options.maxSteps ?? 0) > 0 ? options.maxSteps! : 32;
    let executed = 0;
    for (let index = start; index < steps.length; index++) {
      if (executed >= maxSteps) return { status: "failed", output: value, trace };
      const step = steps[index];
      const input = structuredClone(value);
      try {
        value = structuredClone(await step.run(input));
        trace.push({ stepId: step.stepId, status: "completed", input, output: structuredClone(value) });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        trace.push({ stepId: step.stepId, status: "failed", input, error: message });
        return { status: "failed", output: value, trace };
      }
      executed++;
      if (options.interruptAfter !== undefined && executed >= options.interruptAfter && index + 1 < steps.length) {
        const checkpoint: HarnessCheckpoint = { runId, nextIndex: index + 1, value, trace };
        await this.repository.put(`checkpoint/${runId}`, checkpoint as unknown as LabValue);
        return { status: "interrupted", output: value, trace, checkpoint };
      }
    }
    await this.repository.delete(`checkpoint/${runId}`);
    return { status: "completed", output: value, trace };
  }
}
