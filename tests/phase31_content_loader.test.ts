import {
  COURSE_UNITS,
  LEGACY_MAPPINGS,
  createContentLoader,
  type CourseManifest,
} from "../packages/course-schema/src";
import {
  createLessonEvent,
  reduceLearningEvent,
  type LearningEvent,
} from "../packages/learning-runtime/src/events";

const manifest: CourseManifest = {
  courseId: "agent-newbie-village",
  contentVersion: "phase3.1-test-v1",
  worlds: [{
    worldId: "world-1",
    title: "认识 AI",
    description: "从目标和证据开始。",
    chapters: [{ chapterId: "chapter-1", title: "边界", levelIds: ["level-1"] }],
  }],
  levels: [{ levelId: "level-1", title: "第一步", unitIds: ["m0_ai_boundary"] }],
  units: [{
    unitId: "m0_ai_boundary",
    title: "AI 边界",
    lessonIds: ["lesson-1"],
    prerequisites: [],
  }],
  lessons: [{
    lessonId: "lesson-1",
    unitId: "m0_ai_boundary",
    title: "证据边界",
    learningGoals: ["区分事实与猜测"],
    prerequisites: [],
    knowledgePoints: ["证据"],
    explanation: "先找来源。",
    principle: "没有来源就标记未知。",
    example: "周报支持的事实。",
    operation: { exerciseId: "claim-audit", instructions: "核对两条断言。" },
    commonErrors: ["把猜测当事实"],
    diagnostics: ["检查来源"],
    hints: ["先找原文"],
    validationRules: ["每条事实有来源"],
    completionConditions: ["提交核对表"],
    artifact: { type: "claim-audit", description: "核对表" },
    extensions: ["迁移到另一份周报"],
  }],
};

describe("Phase 3.1 data-driven content loader", () => {
  it("loads a valid lesson, hashes content, and resolves prerequisites without fallback", async () => {
    const loader = createContentLoader(manifest, { unitRegistry: COURSE_UNITS, legacyMappings: LEGACY_MAPPINGS });
    const lesson = await loader.loadLesson("lesson-1");
    expect(lesson.lessonId).toBe("lesson-1");
    expect(loader.contentHash).toMatch(/^[a-f0-9]{16,}$/);
    expect(loader.resolvePrerequisites("m0_prompt_context")).toEqual(["m0_ai_boundary"]);
    expect(loader.resolveLegacyId("ai_camp_1")).toEqual(expect.any(Array));
  });

  it("fails loudly for an unknown unit instead of silently loading an older lesson", async () => {
    const loader = createContentLoader(manifest);
    await expect(loader.loadUnit("m0_prompt_context")).rejects.toThrow("CONTENT_UNIT_NOT_FOUND");
  });

  it("rejects duplicate lesson ids during manifest creation", () => {
    expect(() => createContentLoader({ ...manifest, lessons: [manifest.lessons[0], manifest.lessons[0]] })).toThrow("duplicate");
  });
});

describe("Phase 3.1 learning events", () => {
  it("creates a structured event and reduces observable progress without granting mastery", () => {
    const event = createLessonEvent("UNIT_COMPLETED", {
      localProfileId: "local-profile",
      sessionId: "session-1",
      unitId: "m0_ai_boundary",
      lessonId: "lesson-1",
      attemptId: "attempt-1",
      payload: { validator: "claim-audit" },
    });
    const state = reduceLearningEvent({ completedUnits: [], masteredUnits: [], eventIds: [] }, event);
    expect(event.eventId).toBeTruthy();
    expect(event.schemaVersion).toBe(1);
    expect(state.completedUnits).toContain("m0_ai_boundary");
    expect(state.masteredUnits).not.toContain("m0_ai_boundary");
  });

  it("deduplicates the same event id and preserves event trace", () => {
    const event = createLessonEvent("XP_AWARDED", {
      localProfileId: "local-profile", sessionId: "session-1", unitId: "m0_ai_boundary",
      lessonId: "lesson-1", attemptId: "attempt-1", payload: { amount: 10 },
    });
    const first = reduceLearningEvent({ completedUnits: [], masteredUnits: [], eventIds: [] }, event);
    const second = reduceLearningEvent(first, event);
    expect(second.eventIds).toEqual([event.eventId]);
    expect(second.xp).toBe(first.xp);
  });

  it("accepts all required event names as a discriminated runtime value", () => {
    const names: LearningEvent["eventType"] = "EXECUTION_FAILED";
    expect(names).toBe("EXECUTION_FAILED");
  });
});
