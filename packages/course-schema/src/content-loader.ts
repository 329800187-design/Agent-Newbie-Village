import { COURSE_UNITS } from "./registry";
import { LEGACY_MAPPINGS } from "./mapping";
import { validateCourseContent } from "./content-validate";
import type { CourseUnit, LegacyMapping } from "./types";
import type { ChapterContent, CourseContent, LessonContent, LevelContent, WorldContent } from "./content-types";

export interface CourseManifest {
  courseId: string;
  contentVersion: string;
  worlds: WorldManifest[];
  levels: LevelManifest[];
  units: UnitManifest[];
  lessons: LessonManifest[];
}

export interface WorldManifest {
  worldId: string;
  title: string;
  description: string;
  chapters: ChapterManifest[];
}

export interface ChapterManifest {
  chapterId: string;
  title: string;
  levelIds: string[];
}

export interface LevelManifest {
  levelId: string;
  title: string;
  unitIds: string[];
}

export interface UnitManifest {
  unitId: string;
  title: string;
  lessonIds: string[];
  prerequisites: string[];
}

export type LessonManifest = LessonContent;

export interface ContentLoaderOptions {
  unitRegistry?: readonly CourseUnit[];
  legacyMappings?: readonly LegacyMapping[];
}

export interface ContentLoader {
  readonly manifest: Readonly<CourseManifest>;
  readonly contentHash: string;
  loadWorld(worldId: string): Promise<WorldManifest>;
  loadUnit(unitId: string): Promise<UnitManifest & { lessons: LessonManifest[] }>;
  loadLesson(lessonId: string): Promise<LessonManifest>;
  resolvePrerequisites(unitId: string): string[];
  resolveLegacyId(legacyId: string): string[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  if (isRecord(value)) return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${stableJson(value[key])}`).join(",")}}`;
  return JSON.stringify(value);
}

function contentHash(value: unknown): string {
  // FNV-1a 64 is intentionally local and deterministic; this hash identifies a
  // loaded content manifest, while release artifacts use SHA256 elsewhere.
  let hash = 0xcbf29ce484222325n;
  for (const codePoint of stableJson(value)) {
    hash ^= BigInt(codePoint.codePointAt(0) ?? 0);
    hash = BigInt.asUintN(64, hash * 0x100000001b3n);
  }
  return hash.toString(16).padStart(16, "0");
}

function toCourseContent(manifest: CourseManifest): CourseContent {
  return {
    worlds: manifest.worlds.map((world): WorldContent => ({
      worldId: world.worldId,
      title: world.title,
      chapters: world.chapters.map((chapter): ChapterContent => ({
        chapterId: chapter.chapterId,
        title: chapter.title,
        levels: chapter.levelIds.map(levelId => {
          const level = manifest.levels.find(item => item.levelId === levelId);
          if (!level) throw new Error(`CONTENT_LEVEL_NOT_FOUND:${levelId}`);
          return { levelId: level.levelId, title: level.title, unitIds: [...level.unitIds] } satisfies LevelContent;
        }),
      })),
    })),
    lessons: manifest.lessons.map(lesson => structuredClone(lesson)),
  };
}

function validateManifest(manifest: CourseManifest): void {
  if (!manifest || typeof manifest.courseId !== "string" || typeof manifest.contentVersion !== "string") {
    throw new Error("CONTENT_MANIFEST_INVALID:missing_identity");
  }
  const unitIds = new Set(manifest.units.map(unit => unit.unitId));
  const lessonIds = new Set<string>();
  if (unitIds.size !== manifest.units.length) throw new Error("CONTENT_MANIFEST_INVALID:duplicate_unit");
  for (const lesson of manifest.lessons) {
    if (lessonIds.has(lesson.lessonId)) throw new Error(`CONTENT_MANIFEST_INVALID:duplicate_lesson:${lesson.lessonId}`);
    lessonIds.add(lesson.lessonId);
    if (!unitIds.has(lesson.unitId)) throw new Error(`CONTENT_MANIFEST_INVALID:lesson_unit:${lesson.lessonId}`);
  }
  for (const unit of manifest.units) {
    for (const lessonId of unit.lessonIds) if (!lessonIds.has(lessonId)) throw new Error(`CONTENT_MANIFEST_INVALID:unit_lesson:${lessonId}`);
  }
  const result = validateCourseContent(toCourseContent(manifest));
  if (!result.valid) throw new Error(`CONTENT_MANIFEST_INVALID:${result.errors.join("|")}`);
}

export function createContentLoader(input: CourseManifest, options: ContentLoaderOptions = {}): ContentLoader {
  const manifest = structuredClone(input);
  validateManifest(manifest);
  const units = options.unitRegistry ?? COURSE_UNITS;
  const mappings = options.legacyMappings ?? LEGACY_MAPPINGS;
  const manifestUnits = new Map(manifest.units.map(unit => [unit.unitId, unit]));
  const manifestLessons = new Map(manifest.lessons.map(lesson => [lesson.lessonId, lesson]));
  const manifestWorlds = new Map(manifest.worlds.map(world => [world.worldId, world]));
  const registryUnits = new Map(units.map(unit => [unit.unitId, unit]));
  const legacy = new Map(mappings.map(mapping => [mapping.legacyId, mapping]));
  return {
    manifest,
    contentHash: contentHash(manifest),
    async loadWorld(worldId) {
      const world = manifestWorlds.get(worldId);
      if (!world) throw new Error(`CONTENT_WORLD_NOT_FOUND:${worldId}`);
      return structuredClone(world);
    },
    async loadUnit(unitId) {
      const unit = manifestUnits.get(unitId);
      if (!unit) throw new Error(`CONTENT_UNIT_NOT_FOUND:${unitId}`);
      const registry = registryUnits.get(unitId);
      if (!registry) throw new Error(`CONTENT_UNIT_NOT_REGISTERED:${unitId}`);
      return { ...structuredClone(unit), lessons: unit.lessonIds.map(lessonId => {
        const lesson = manifestLessons.get(lessonId);
        if (!lesson) throw new Error(`CONTENT_LESSON_NOT_FOUND:${lessonId}`);
        return structuredClone(lesson);
      }) };
    },
    async loadLesson(lessonId) {
      const lesson = manifestLessons.get(lessonId);
      if (!lesson) throw new Error(`CONTENT_LESSON_NOT_FOUND:${lessonId}`);
      return structuredClone(lesson);
    },
    resolvePrerequisites(unitId) {
      const unit = registryUnits.get(unitId);
      if (!unit) throw new Error(`CONTENT_UNIT_NOT_REGISTERED:${unitId}`);
      return [...unit.prerequisites];
    },
    resolveLegacyId(legacyId) {
      const mapping = legacy.get(legacyId);
      if (!mapping) throw new Error(`LEGACY_ID_NOT_FOUND:${legacyId}`);
      return mapping.targetMappings.map(target => target.newUnitId);
    },
  };
}
