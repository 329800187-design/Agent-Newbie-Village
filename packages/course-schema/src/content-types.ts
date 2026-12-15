export interface CourseContent {
  worlds: WorldContent[];
  lessons: LessonContent[];
}

export interface WorldContent {
  worldId: string;
  title: string;
  chapters: ChapterContent[];
}

export interface ChapterContent {
  chapterId: string;
  title: string;
  levels: LevelContent[];
}

export interface LevelContent {
  levelId: string;
  title: string;
  unitIds: string[];
}

export interface LessonContent {
  lessonId: string;
  unitId: string;
  title: string;
  /** Phase 3.2 presents these fields as the four-step teaching experience. */
  why?: string;
  learningGoals: string[];
  /** Existing Course Unit IDs. An introductory lesson may have none. */
  prerequisites: string[];
  knowledgePoints: string[];
  explanation: string;
  principle: string;
  example: string;
  operation: { exerciseId: string; instructions: string };
  commonErrors: string[];
  diagnostics: string[];
  hints: string[];
  validationRules: string[];
  completionConditions: string[];
  artifact: { type: string; description: string };
  extensions: string[];
  agentUseCase?: string;
  steps?: string[];
  failureEvidence?: string[];
  repairTask?: string;
  challenge?: string;
  ahaMoment?: string;
  outcome?: string;
  nextStep?: string;
}
