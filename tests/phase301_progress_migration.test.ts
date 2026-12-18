import { describe, expect, it } from "vitest";
import { PHASE301_COURSE_UNITS } from "../packages/course-schema/src";
import { MemoryRepository, ProgressStore, type ProgressEvent } from "../packages/learning-runtime/src";

function completion(id: string, unitId: string): ProgressEvent {
  return { id, unitId, kind: "completion", evidence: { valid: true, independent: false, runId: `${unitId}-run`, taskId: `${unitId}-task` } };
}

describe("3.0.1 curriculum progress migration", () => {
  it("replays historical 3.0 events without losing completed lessons under the new order", async () => {
    const repository = new MemoryRepository();
    await repository.open();
    const first = completion("phase32-completion:m0_ai_boundary", "m0_ai_boundary");
    const oldPrompt = completion("phase32-completion:m0_prompt_context", "m0_prompt_context");
    await repository.put("event/" + first.id, first as never);
    await repository.put("event/" + oldPrompt.id, oldPrompt as never);
    await repository.put("course-migration/agent-village-3.0.1", { schemaVersion: "agent-village-3.0.1-curriculum-v1", historicalEventIds: [first.id, oldPrompt.id] });

    const snapshot = await new ProgressStore(repository, PHASE301_COURSE_UNITS).snapshot();
    expect(snapshot.states.m0_ai_boundary).toBe("COMPLETED");
    expect(snapshot.states.m0_prompt_context).toBe("COMPLETED");
    expect(snapshot.states.m0_verify).toBe("AVAILABLE");
    expect(snapshot.states.m1_terminal).toBe("LOCKED");
  });
});
