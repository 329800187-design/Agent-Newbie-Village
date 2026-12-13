import {
  simulateLearner,
  type LearnerProfile,
  type VisibleLesson,
  type VisibleScreen,
} from "../packages/learning-runtime/src/novice-simulators";

function createVisibleLesson(): VisibleLesson {
  const hiddenCompletion = vi.fn(() => {
    throw new Error("hidden completion method must never be called");
  });
  const state = (answer: string, status: VisibleScreen["status"] = "READY"): VisibleScreen => ({
    status,
    answer,
    visibleMessage: status === "FAILED" ? "请根据提示修复后重试" : status === "COMPLETED" ? "验证通过" : "等待提交",
  });

  return {
    lessonId: "novice-visible-repair",
    title: "用可见提示修复一个结构化答案",
    visibleUi: {
      start: () => state(""),
      submit: (screen, answer) => state(answer, answer === "summary|facts|unknowns|next_steps" ? "COMPLETED" : "FAILED"),
      requestHint: (screen) => ({ ...screen, visibleMessage: "检查四个必需字段，并按模板顺序填写" }),
      repair: (_screen, answer) => state(answer),
      exportArtifact: (screen) => ({ name: "novice-visible-repair.json", content: JSON.stringify(screen) }),
    },
    validate: (screen) => ({
      valid: screen.status === "COMPLETED" && screen.answer === "summary|facts|unknowns|next_steps",
      errorCode: screen.status === "COMPLETED" ? undefined : "OUTPUT_SCHEMA_INCOMPLETE",
    }),
    profileScripts: {
      ZERO_PROGRAMMING: [
        { type: "submit", value: "summary|facts" },
        { type: "hint" },
        { type: "repair", value: "summary|facts|unknowns|next_steps" },
        { type: "submit", value: "summary|facts|unknowns|next_steps" },
        { type: "export" },
      ],
      CHATGPT_USER: [
        { type: "submit", value: "summary|facts|unknowns|next_steps|unsupported_claim" },
        { type: "hint" },
        { type: "repair", value: "summary|facts|unknowns|next_steps" },
        { type: "submit", value: "summary|facts|unknowns|next_steps" },
        { type: "export" },
      ],
      BEGINNER_PYTHON: [
        { type: "submit", value: "summary|facts" },
        { type: "hint" },
        { type: "repair", value: "summary|facts|unknowns|next_steps" },
        { type: "submit", value: "summary|facts|unknowns|next_steps" },
        { type: "export" },
      ],
    },
    // This property is intentionally outside the visible lesson contract. The simulator must not inspect or call it.
    hiddenCompletion,
  } as VisibleLesson & { hiddenCompletion: () => never };
}

describe("Phase 3 novice simulations", () => {
  it.each(["ZERO_PROGRAMMING", "CHATGPT_USER", "BEGINNER_PYTHON"] as LearnerProfile[])(
    "%s completes through visible failure, hint, repair, validation, and export",
    (profile) => {
      const result = simulateLearner(profile, createVisibleLesson());

      expect(result.status).toBe("COMPLETED");
      expect(result.lessonId).toBe("novice-visible-repair");
      expect(result.events.map((event) => event.type)).toEqual([
        "start", "submit", "validate", "hint", "repair", "submit", "validate", "export",
      ]);
      expect(result.validationAttempts).toBe(2);
      expect(result.failureCodes).toEqual(["OUTPUT_SCHEMA_INCOMPLETE"]);
      expect(result.artifact).toMatchObject({ name: "novice-visible-repair.json" });
    },
  );

  it("does not use an internal completion method or bypass the visible validator", () => {
    const lesson = createVisibleLesson();
    const result = simulateLearner("ZERO_PROGRAMMING", lesson);
    expect((lesson as VisibleLesson & { hiddenCompletion: ReturnType<typeof vi.fn> }).hiddenCompletion).not.toHaveBeenCalled();
    expect(result.validated).toBe(true);
    expect(result.status).toBe("COMPLETED");
  });

  it("reports a blocked visible flow instead of claiming completion when validation never passes", () => {
    const lesson = createVisibleLesson();
    const blocked = {
      ...lesson,
      profileScripts: {
        ...lesson.profileScripts,
        ZERO_PROGRAMMING: [{ type: "submit" as const, value: "summary|facts" }],
      },
    };

    const result = simulateLearner("ZERO_PROGRAMMING", blocked);
    expect(result.status).toBe("BLOCKED");
    expect(result.validated).toBe(false);
    expect(result.artifact).toBeUndefined();
  });
});
