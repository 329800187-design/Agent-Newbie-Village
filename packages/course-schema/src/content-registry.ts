import type { CourseContent } from "./content-types";
import { validateCourseContent } from "./content-validate";

export function createContentRegistry(content: CourseContent) {
  const result = validateCourseContent(content);
  if (!result.valid) throw new Error(result.errors.join("\n"));

  const { worlds, lessons } = structuredClone(content);
  const worldsById = new Map(worlds.map((world) => [world.worldId, world]));
  const lessonsById = new Map(lessons.map((lesson) => [lesson.lessonId, lesson]));

  return {
    getWorld: (id: string) => structuredClone(worldsById.get(id)),
    getLesson: (id: string) => structuredClone(lessonsById.get(id)),
  };
}
