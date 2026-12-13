import { COURSE_UNITS } from "./registry";

const LESSON_TEXT_FIELDS = ["unitId", "title", "explanation", "principle", "example"] as const;
const LESSON_LIST_FIELDS = [
  "learningGoals", "knowledgePoints", "commonErrors", "diagnostics", "hints",
  "validationRules", "completionConditions", "extensions",
] as const;

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function isText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function validateCourseContent(value: unknown): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  const unitIds = new Set(COURSE_UNITS.map((unit) => unit.unitId));
  const seenWorlds = new Set<string>();
  const seenLessons = new Set<string>();
  const seenLessonText = new Set<string>();

  function requireText(value: unknown, path: string): void {
    if (!isText(value)) errors.push(`${path}: expected non-empty text`);
  }

  function requireList(value: unknown, path: string, allowEmpty = false): unknown[] {
    if (Array.isArray(value) && (allowEmpty || value.length > 0)) return value;
    errors.push(`${path}: expected ${allowEmpty ? "a list" : "a non-empty list"}`);
    return [];
  }

  function checkId(value: unknown, path: string, seen: Set<string>): void {
    requireText(value, path);
    if (!isText(value)) return;
    if (seen.has(value.trim())) errors.push(`${path}: duplicate ${path.split(".").at(-1)} ${value}`);
    seen.add(value.trim());
  }

  function checkUnit(value: unknown, path: string): void {
    if (isText(value) && !unitIds.has(value)) errors.push(`${path}: unknown Unit ${value}`);
  }

  function checkUnitList(value: unknown, path: string, allowEmpty = false): void {
    for (const [index, id] of requireList(value, path, allowEmpty).entries()) {
      requireText(id, `${path}[${index}]`);
      checkUnit(id, `${path}[${index}]`);
    }
  }

  const course = record(value);
  for (const [index, value] of requireList(course.worlds, "worlds", true).entries()) {
    const world = record(value);
    const path = `worlds[${index}]`;
    const seenChapters = new Set<string>();
    checkId(world.worldId, `${path}.worldId`, seenWorlds);
    requireText(world.title, `${path}.title`);
    for (const [chapterIndex, value] of requireList(world.chapters, `${path}.chapters`).entries()) {
      const chapter = record(value);
      const chapterPath = `${path}.chapters[${chapterIndex}]`;
      const seenLevels = new Set<string>();
      checkId(chapter.chapterId, `${chapterPath}.chapterId`, seenChapters);
      requireText(chapter.title, `${chapterPath}.title`);
      for (const [levelIndex, value] of requireList(chapter.levels, `${chapterPath}.levels`).entries()) {
        const level = record(value);
        const levelPath = `${chapterPath}.levels[${levelIndex}]`;
        checkId(level.levelId, `${levelPath}.levelId`, seenLevels);
        requireText(level.title, `${levelPath}.title`);
        checkUnitList(level.unitIds, `${levelPath}.unitIds`);
      }
    }
  }

  for (const [index, value] of requireList(course.lessons, "lessons", true).entries()) {
    const lesson = record(value);
    const path = `lessons[${index}]`;
    checkId(lesson.lessonId, `${path}.lessonId`, seenLessons);
    for (const field of LESSON_TEXT_FIELDS) requireText(lesson[field], `${path}.${field}`);
    for (const field of LESSON_LIST_FIELDS) {
      for (const [itemIndex, item] of requireList(lesson[field], `${path}.${field}`).entries()) {
        requireText(item, `${path}.${field}[${itemIndex}]`);
      }
    }
    checkUnit(lesson.unitId, `${path}.unitId`);
    checkUnitList(lesson.prerequisites, `${path}.prerequisites`, true);
    const operation = record(lesson.operation);
    requireText(operation.exerciseId, `${path}.operation.exerciseId`);
    requireText(operation.instructions, `${path}.operation.instructions`);
    const artifact = record(lesson.artifact);
    requireText(artifact.type, `${path}.artifact.type`);
    requireText(artifact.description, `${path}.artifact.description`);

    const teachingText = [lesson.explanation, lesson.principle, lesson.example, operation.instructions];
    if (teachingText.every(isText)) {
      const key = JSON.stringify(teachingText.map((text) => text.trim().replace(/\s+/g, " ")));
      if (seenLessonText.has(key)) errors.push(`${path}: duplicate lesson text`);
      seenLessonText.add(key);
    }
  }

  return { valid: errors.length === 0, errors };
}
