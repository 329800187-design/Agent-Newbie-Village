import { describe, expect, it } from "vitest";
import { PHASE32_LESSON_REGISTRY } from "../packages/course-schema/src";
import { renderLessonMarkup } from "../apps/learner/src/lesson-renderer";

describe("Phase 3.2 lesson experience", () => {
  it("gives every playable Unit an independent teaching design", () => {
    const lessons = PHASE32_LESSON_REGISTRY.filter(lesson => lesson.unitId !== "m2_c_elective" && lesson.unitId !== "m5_mcp" && lesson.unitId !== "m5_multi_agent_elective");
    expect(lessons).toHaveLength(36);
    expect(new Set(lessons.map(lesson => lesson.title)).size).toBe(36);
    expect(new Set(lessons.map(lesson => lesson.operation.instructions)).size).toBe(36);
    for (const lesson of lessons) {
      expect(lesson.why).toBeTruthy();
      expect(lesson.agentUseCase).toBeTruthy();
      expect(lesson.steps?.length).toBeGreaterThanOrEqual(3);
      expect(lesson.failureEvidence?.length).toBeGreaterThan(0);
      expect(lesson.repairTask).toBeTruthy();
      expect(lesson.challenge).toBeTruthy();
      expect(lesson.ahaMoment).toBeTruthy();
      expect(lesson.nextStep).toBeTruthy();
    }
  });

  it("renders the four-step lesson and progressive hints without leaking the answer", () => {
    const lesson = PHASE32_LESSON_REGISTRY.find(item => item.unitId === "m0_privacy")!;
    const initial = renderLessonMarkup(lesson, { failureCount: 0, showTechnicalDetails: false, showAha: false });
    expect(initial).toContain("目标卡");
    expect(initial).toContain("动手任务");
    expect(initial).toContain("渐进提示");
    expect(initial).toContain("啊哈时刻");
    expect(initial).toContain("第一次错误后显示方向提示");
    expect(initial).not.toContain("id_number\">REJECT");
    const repaired = renderLessonMarkup(lesson, { failureCount: 2, showTechnicalDetails: true, showAha: true });
    expect(repaired).toContain('data-hint-level="2"');
    expect(repaired).toContain('data-testid="lesson-aha"');
    expect(repaired).not.toContain("hidden data-testid=\"lesson-aha\"");
  });
});
