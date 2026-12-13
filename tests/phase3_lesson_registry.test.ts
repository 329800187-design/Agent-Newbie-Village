import {
  COURSE_STATUS_MATRIX,
  COURSE_UNITS,
  createContentRegistry,
  LESSON_REGISTRY,
  validateCourseContent,
} from "../packages/course-schema/src/index";
import { PROMPT_BUILDER_EXERCISE } from "../packages/exercise-engine/src/index";

const expectedLessonUnits = [
  "m0_ai_boundary", "m0_prompt_context", "m0_verify", "m1_terminal", "m1_files",
  "m1_artifact", "m2_state", "m2_control_flow", "m2_function_io", "m2_trace",
];

describe("work-brief lesson registry", () => {
  it("publishes one complete and uniquely addressable lesson for each slice Unit", () => {
    expect(LESSON_REGISTRY).toBeDefined();
    expect(LESSON_REGISTRY.map((lesson) => lesson.unitId).sort()).toEqual([...expectedLessonUnits].sort());

    const content = { worlds: [], lessons: LESSON_REGISTRY };
    expect(validateCourseContent(content)).toEqual({ valid: true, errors: [] });
    const registry = createContentRegistry(content);

    for (const lesson of LESSON_REGISTRY) {
      expect(registry.getLesson(lesson.lessonId)).toEqual(lesson);
      expect(lesson.prerequisites).toEqual(COURSE_UNITS.find((unit) => unit.unitId === lesson.unitId)?.prerequisites);
    }
  });

  it("rejects copied teaching text for a different Unit and lesson ID", () => {
    expect(LESSON_REGISTRY).toBeDefined();
    const lesson = LESSON_REGISTRY.find((item) => item.unitId === "m0_prompt_context")!;
    const copy = {
      ...lesson,
      lessonId: "copied-teaching-text",
      unitId: "m0_privacy",
      title: "不同标题",
    };

    expect(() => createContentRegistry({ worlds: [], lessons: [...LESSON_REGISTRY, copy] }))
      .toThrow(/duplicate lesson text/);
  });

  it("distinguishes the state exercise readiness rule from an empty-source prototype run", () => {
    const lesson = LESSON_REGISTRY.find((item) => item.unitId === "m2_state")!;

    expect(lesson.explanation).toContain("练习模型");
    expect(lesson.explanation).toMatch(/Phase 2.*MockProvider.*资料为空.*通过结构校验/);
    expect(lesson.operation.instructions).toMatch(/0 份资料.*填齐四个必需字段/);
    expect(lesson.validationRules.join(" ")).toMatch(/0 份资料.*字段齐全.*未就绪/);
  });

  it.each(["m2_control_flow", "m2_function_io"])("scopes %s to the learner's exercise model", (unitId) => {
    const lesson = LESSON_REGISTRY.find((item) => item.unitId === unitId)!;

    expect(lesson.explanation).toContain("练习模型");
    expect(lesson.operation.instructions).toContain("0 份资料");
  });

  it("requires terminal evidence of reading the same file by both path types", () => {
    const lesson = LESSON_REGISTRY.find((item) => item.unitId === "m1_terminal")!;

    expect(lesson.operation.instructions).toMatch(/绝对路径.*cat/);
    expect(lesson.validationRules.join(" ")).toMatch(/相对路径.*绝对路径.*相同/);
    expect(lesson.artifact.description).toContain("绝对路径");
  });

  it("links the prompt lesson to the shipped Prompt Builder exercise", () => {
    expect(LESSON_REGISTRY).toBeDefined();
    const lesson = LESSON_REGISTRY.find((item) => item.unitId === "m0_prompt_context");
    const row = COURSE_STATUS_MATRIX.find((item) => item.unitId === "m0_prompt_context");

    expect(lesson?.operation.exerciseId).toBe(PROMPT_BUILDER_EXERCISE.exerciseId);
    expect(row?.exerciseTypes).toEqual([PROMPT_BUILDER_EXERCISE.type]);
  });
});

describe("course status matrix", () => {
  it("covers the 39 existing Units exactly once", () => {
    expect(COURSE_STATUS_MATRIX).toBeDefined();
    expect(COURSE_STATUS_MATRIX).toHaveLength(39);
    expect(COURSE_STATUS_MATRIX.map((row) => row.unitId).sort())
      .toEqual(COURSE_UNITS.map((unit) => unit.unitId).sort());
    expect(new Set(COURSE_STATUS_MATRIX.map((row) => row.unitId)).size).toBe(39);
  });

  it("keeps authored practice with no implemented validator and all other unsupported Units SPEC_ONLY", () => {
    expect(COURSE_STATUS_MATRIX).toBeDefined();
    const supported = COURSE_STATUS_MATRIX.filter((row) => row.implementationStatus !== "SPEC_ONLY");
    expect(supported.map((row) => row.unitId).sort()).toEqual(["m0_prompt_context", "m1_artifact", "m2_trace"]);
    expect(COURSE_STATUS_MATRIX.filter((row) => row.implementationStatus === "SPEC_ONLY")).toHaveLength(36);

    const lessonsByUnit = new Map(LESSON_REGISTRY.map((lesson) => [lesson.unitId, lesson]));
    for (const row of COURSE_STATUS_MATRIX) {
      const lesson = lessonsByUnit.get(row.unitId);
      expect(row.evidenceType, row.unitId).toBe(lesson?.artifact.type ?? null);
      expect(Array.isArray(row.exerciseTypes), row.unitId).toBe(true);
      if (lesson) expect(row.exerciseTypes.length, row.unitId).toBeGreaterThan(0);
      else expect(row.exerciseTypes, row.unitId).toEqual([]);

      if (row.implementationStatus === "SPEC_ONLY") {
        expect(row.validatorId, row.unitId).toBeNull();
      } else {
        expect(row.implementationStatus, row.unitId).toBe("TEST_VERIFIED");
        expect(row.validatorId, row.unitId).toBe("validateProviderResult");
      }
    }
  });

  it("keeps optional tracks aligned with elective flags and off non-elective prerequisite paths", () => {
    expect(COURSE_STATUS_MATRIX).toBeDefined();
    const optionalUnits = COURSE_STATUS_MATRIX.filter((row) => row.track === "OPTIONAL").map((row) => row.unitId);
    expect([...optionalUnits].sort()).toEqual(COURSE_UNITS.filter((unit) => unit.elective).map((unit) => unit.unitId).sort());

    for (const unit of COURSE_UNITS.filter((unit) => !unit.elective)) {
      expect(unit.prerequisites.filter((id) => optionalUnits.includes(id)), unit.unitId).toEqual([]);
    }

    for (const row of COURSE_STATUS_MATRIX) {
      expect(["CORE_MAINLINE", "OPTIONAL", "ADVANCED"], row.unitId).toContain(row.track);
    }
  });
});
