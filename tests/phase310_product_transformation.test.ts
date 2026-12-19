import {
  PHASE310_FIRST_SUCCESS_STEPS,
  PHASE310_PRODUCT_VERSION,
  PHASE310_PROGRESS_MIGRATION_KEY,
  PHASE310_RUNTIME_ANATOMY_LABELS,
  PHASE310_WORKSHOP_TASKS,
  phase310FirstSuccessProgress,
  phase310WorkshopTask,
} from "../packages/course-schema/src";

describe("Agent 新手村 3.1 product transformation", () => {
  it("keeps the product-level version and independent migration boundary", () => {
    expect(PHASE310_PRODUCT_VERSION).toBe("agent-village-3.1.0-product-v1");
    expect(PHASE310_PROGRESS_MIGRATION_KEY).toBe("course-migration/agent-village-3.1.0");
  });

  it("provides six practical task categories with real runtime routes", () => {
    expect(PHASE310_WORKSHOP_TASKS).toHaveLength(6);
    expect(PHASE310_WORKSHOP_TASKS.map(task => task.id)).toEqual([
      "meeting-brief", "weekly-report", "csv-cleaning", "file-organizer", "knowledge-retrieval", "customer-routing",
    ]);
    expect(PHASE310_WORKSHOP_TASKS.every(task => task.sampleFiles.length > 0 && task.beginnerSteps.length >= 3 && task.artifact.length > 0)).toBe(true);
    expect(phase310WorkshopTask("missing").id).toBe("meeting-brief");
  });

  it("defines an evidence-led first success rather than a completion click", () => {
    expect(PHASE310_FIRST_SUCCESS_STEPS).toHaveLength(8);
    expect(PHASE310_FIRST_SUCCESS_STEPS.map(step => step.id)).toEqual([
      "open-sources", "set-goal", "choose-output", "run", "inspect", "change", "compare", "export",
    ]);
    expect(phase310FirstSuccessProgress(["open-sources", "run", "export"])).toBe(3);
    expect(PHASE310_RUNTIME_ANATOMY_LABELS).toContain("Tool");
    expect(PHASE310_RUNTIME_ANATOMY_LABELS).toContain("Validation");
    expect(PHASE310_RUNTIME_ANATOMY_LABELS).toContain("Artifact");
  });
});
