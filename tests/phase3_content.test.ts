import { createContentRegistry, validateCourseContent } from "../packages/course-schema/src/index";
import type { CourseContent } from "../packages/course-schema/src/index";

const course: CourseContent = {
  worlds: [{
    worldId: "work-brief",
    title: "工作简报",
    chapters: [{
      chapterId: "prompting",
      title: "结构化提示词",
      levels: [{ levelId: "format", title: "选择输出格式", unitIds: ["m0_prompt_context"] }],
    }],
  }],
  lessons: [{
    lessonId: "prompt-format",
    unitId: "m0_prompt_context",
    title: "比较输出格式",
    learningGoals: ["观察格式字段如何影响结果"],
    prerequisites: ["m0_ai_boundary"],
    knowledgePoints: ["输出结构与展示格式"],
    explanation: "同一份简报可以用不同格式呈现。",
    principle: "结构化字段由约定定义，展示形式由格式参数选择。",
    example: "会议纪要可用简报阅读，也可用表格对照。",
    operation: { exerciseId: "prompt-builder", instructions: "分别运行简报和表格格式，比较输出。" },
    commonErrors: ["删除必填输出结构来更改展示格式"],
    diagnostics: ["检查请求是否含有输出结构"],
    hints: ["对比两次请求中的格式字段"],
    validationRules: ["输出格式必须与请求一致"],
    completionConditions: ["提交通过验证的输出"],
    artifact: { type: "work-brief", description: "含来源的结构化简报" },
    extensions: ["在结构不变时比较不同约束下的输出"],
  }],
};

describe("data-driven course content", () => {
  it("rejects an empty lesson with field-specific diagnostics", () => {
    const result = validateCourseContent({ ...course, lessons: [{}] });

    expect(result.valid).toBe(false);
    for (const field of [
      "lessonId", "unitId", "title", "learningGoals", "prerequisites", "knowledgePoints",
      "explanation", "principle", "example", "operation", "commonErrors", "diagnostics", "hints",
      "validationRules", "completionConditions", "artifact", "extensions",
    ]) {
      expect(result.errors.some((error) => error.startsWith(`lessons[0].${field}`))).toBe(true);
    }
  });

  it("rejects copied lesson text even when its ID and title differ", () => {
    const duplicate = { ...course.lessons[0], lessonId: "copied", title: "另一课" };

    expect(validateCourseContent({ ...course, lessons: [...course.lessons, duplicate] }).errors)
      .toContainEqual(expect.stringContaining("duplicate lesson text"));
  });

  it("rejects an unknown Unit and a blank exercise operation", () => {
    const lesson = { ...course.lessons[0], unitId: "unknown", operation: { exerciseId: "prompt-builder", instructions: " " } };
    const result = validateCourseContent({ ...course, lessons: [lesson] });

    expect(result.valid).toBe(false);
    expect(result.errors).toEqual(expect.arrayContaining([
      expect.stringContaining("unknown Unit"),
      expect.stringContaining("operation.instructions"),
    ]));
  });

  it("indexes valid worlds and lessons by stable IDs", () => {
    expect(validateCourseContent(course)).toEqual({ valid: true, errors: [] });

    const registry = createContentRegistry(course);
    expect(registry.getWorld("work-brief")).toEqual(course.worlds[0]);
    expect(registry.getLesson("prompt-format")).toEqual(course.lessons[0]);
    expect(registry.getLesson("missing")).toBeUndefined();
    expect(() => createContentRegistry({ ...course, lessons: [course.lessons[0], course.lessons[0]] }))
      .toThrow(/duplicate lessonId/);
  });
});
