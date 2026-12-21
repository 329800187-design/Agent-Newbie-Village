import {
  PHASE32_COURSE_MANIFEST,
  PHASE32_STATUS_MATRIX,
  TECH_REFERENCE_REGISTRY,
  PHASE4_WORLD_ART_REGISTRY,
  PHASE4_CHARACTER_REGISTRY,
  PHASE5_CONTENT_METADATA,
  phase302UnitQuality,
  PHASE304_CURRICULUM_VERSION,
  PHASE304_PROGRESS_MIGRATION_KEY,
  PHASE304_EXPERIENCE_SURFACES,
  PHASE310_PRODUCT_VERSION,
  PHASE310_PROGRESS_MIGRATION_KEY,
  PHASE310_WORKSHOP_TASKS,
  phase310WorkshopTask,
  PHASE320_PRODUCT_VERSION,
  PHASE320_PROGRESS_MIGRATION_KEY,
  PHASE320_RELEASE_VERSION,
  PHASE320_DEFAULT_AUDIO_SETTINGS,
  normalizePhase320AudioSettings,
  type Phase320AudioChannel,
  type Phase320AudioSettings,
  type Phase320CharacterState,
  PHASE321_PRODUCT_VERSION,
  PHASE321_PROGRESS_MIGRATION_KEY,
  PHASE321_RELEASE_VERSION,
  phase321UnitReview,
  type Phase321UnitReview,
  PHASE322_PRODUCT_VERSION,
  PHASE322_PROGRESS_MIGRATION_KEY,
  PHASE322_RELEASE_VERSION,
  PHASE323_PRODUCT_VERSION,
  PHASE323_PROGRESS_MIGRATION_KEY,
  PHASE324_PRODUCT_VERSION,
  PHASE324_PROGRESS_MIGRATION_KEY,
  PHASE324_RELEASE_VERSION,
  migratePhase324Settings,
  PHASE323_AGENT_SCENARIOS,
  PHASE323_WORKFLOW_SCENARIOS,
  phase323AgentScenario,
  phase323WorkflowScenario,
  phase323ProjectScenario,
  type Phase323AgentScenario,
  type Phase323WorkflowScenario,
  PHASE303_FIRST_STAGE_FLOW,
  PHASE303_AI_COMPETENCIES,
  phase303UnitDepth,
  PHASE301_COURSE_UNITS,
  getPhase301TeachingFlow,
  phase5ErrorTeaching,
  phase5BossChallenge,
  phase4BossPath,
  phase4CharacterActionPath,
  phase4WorldPath,
  WORLD_REGISTRY,
  createPhase32ContentLoader,
  type Phase32LessonContent,
} from "../../../packages/course-schema/src";
import {
  PHASE32_EXERCISE_REGISTRY,
  createMasteryChallengeRegistry,
  createPhase32ExerciseEngine,
  type Phase32ExerciseInput,
  type Phase32ExerciseOutput,
  createPhase51BossChallengeInstance,
  runPhase51BossChallenge,
  PHASE51_BOSS_FORM_TYPE,
  type Phase51BossChallengeInstance,
} from "../../../packages/exercise-engine/src";
import {
  AgentRuntime,
  ArtifactStore,
  ContextBuilder,
  EvaluationEngine,
  type EvaluationJsonSchema,
  HarnessRuntime,
  IndexedDbRepository,
  MemoryStore,
  ProgressStore,
  PythonRuntime,
  ScopedMemoryStore,
  SaveRepository,
  ToolRegistry,
  WorkflowRuntime,
  createBrowserPyodideWorker,
  createProjectDraft,
  exportProjectBundle,
  importProjectBundle,
  loadProjectWorkspaces,
  saveProjectWorkspace,
  GraduationValidator,
  type GraduationCandidate,
  type GraduationEvidence,
  parseSkill,
  repairWorkBriefDraft,
  runProjectDraft,
  verifyProjectDraftIndependently,
  runSkillPlayground,
  sha256Json,
  validateSkill,
  type ProjectDraft,
  type ProjectExportBundle,
  type ProjectWorkspaceRun,
  WORK_BRIEF_SOURCES,
  type LabValue,
  runLocalRetrievalLab,
} from "../../../packages/learning-runtime/src";
import { createWorkflowTemplate, validateWorkflowGraph, WorkflowEditorModel } from "../../../packages/learning-runtime/src/workflow-editor-model";
import type { WorkflowGraph } from "../../../packages/learning-runtime/src/workflow";
import type { ExerciseSnapshot } from "../../../packages/exercise-engine/src/types";
import { renderCharacterGuide } from "./character-guide";
import { renderLesson } from "./lesson-renderer";
import { renderPhase32WorldMap } from "./phase32-world-map";
import { collectExerciseInput, renderExerciseRenderer } from "./exercise-renderer";
import { createPhase5Onboarding, onboardingNext, readPhase5Onboarding, renderPhase5Onboarding, type Phase5OnboardingState } from "./phase5-onboarding";
import type { Phase5BossWorldId } from "../../../packages/course-schema/src/phase5-boss-challenges";
import { renderPhase310GrowthProfile, renderPhase310RuntimeAnatomy, renderPhase310Workshop } from "./phase310-workshop";
import { Phase320AudioManager, type Phase320SoundId } from "./audio-manager";
import { WARM_THEME_BASE, WARM_THEME_OVERRIDES } from "./design-tokens";

type Phase = "LOADING" | "READY" | "ERROR" | "RUNNING";
type LabId = "workbench" | "course" | "api" | "python" | "agent" | "retrieval" | "workflow" | "skill" | "mcp" | "context" | "memory" | "harness" | "evals";
type NavId = "map" | "task" | "dictionary" | "labs" | "projects" | "achievements" | "settings";
type ProjectId = ProjectDraft["projectId"];

const esc = (value: string): string => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const json = (value: unknown): string => esc(JSON.stringify(value, null, 2));
const isRecord = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === "object" && !Array.isArray(value);
const phase301StyleRules = `.lesson-everyday-example{padding:.65rem .8rem;border-left:3px solid #9ff0c4;background:rgba(159,240,196,.07);color:#d9e8e2}.lesson-minimum-example,.lesson-scaffold,.lesson-error-teaching,.lesson-independent{border:1px solid #3c5687;border-radius:12px;padding:.8rem;background:#172744;margin-bottom:.7rem}.lesson-scaffold{border-color:#68d7a2}.lesson-mode-buttons,.lesson-help-actions{display:flex;flex-wrap:wrap;gap:.4rem;margin:.45rem 0}.lesson-mode-buttons button,.lesson-help-actions button{font-size:.75rem;padding:.45rem .7rem}.lesson-error-teaching{border-color:#e17d62;background:rgba(225,125,98,.09)}.error-teaching-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.55rem}.error-teaching-grid p{margin:.15rem 0;color:#dbe5f8}.lesson-independent{border-color:#ffd078}.lesson-independent--locked{opacity:.78;border-style:dashed}.practice-environment{margin-top:.8rem;border:1px solid #3c5687;border-radius:12px;padding:.8rem;background:#101e34}.environment-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.55rem}.environment-grid section{border:1px solid rgba(159,240,196,.2);border-radius:10px;padding:.55rem;background:#0d192b}.environment-grid strong{color:#9ff0c4;font-size:.8rem}.environment-grid pre{margin:.4rem 0 0;max-height:180px;font-size:.72rem}.setting-toggle{display:flex;align-items:center;gap:.55rem;color:#dbe5f8}.setting-toggle input{width:auto}@media(max-width:680px){.error-teaching-grid,.environment-grid{grid-template-columns:1fr}}[data-reduced-motion="true"] *{animation:none!important;transition:none!important;scroll-behavior:auto!important}`;
const phase302StyleRules = `.beginner-action-card{border:1px solid #68d7a2;border-radius:12px;padding:.8rem;background:linear-gradient(135deg,rgba(104,215,162,.12),rgba(35,55,94,.35));margin:.7rem 0}.beginner-action-card strong{color:#9ff0c4}.teaching-contract{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.55rem;margin:.7rem 0}.teaching-contract>section,.mode-contract,.guided-action,.independent-proof,.workbench-link,.python-practice-flow{border:1px solid #3c5687;border-radius:10px;padding:.65rem;background:#14243d}.teaching-contract strong,.mode-contract strong,.workbench-link strong{color:#9ff0c4}.teaching-contract p,.mode-contract p,.guided-action p,.independent-proof p,.workbench-link p{margin:.25rem 0;color:#dbe5f8}.mode-contract{border-color:#ffd078}.mode-message{border:1px solid #ffd078;border-radius:10px;padding:.55rem;background:rgba(255,208,120,.1);color:#ffe9b0}.guided-action{border-color:#68d7a2}.independent-proof{border-color:#d99cff}.workbench-link{border-color:#77b7ff}.workbench-link code{color:#b8d7ff}.python-practice-flow{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.45rem;margin:.7rem 0}.python-practice-flow span{padding:.45rem;border-radius:8px;background:rgba(104,215,162,.08);color:#dbe5f8;font-size:.78rem;text-align:center}@media(max-width:680px){.teaching-contract,.python-practice-flow{grid-template-columns:1fr}.teaching-contract>section{min-width:0}}`;
const phase303StyleRules = `.ai-competency-grid,.unit-quality-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.65rem;margin:.8rem 0}.ai-competency-card,.unit-quality-card,.lab-boundary,.api-trace,.retrieval-result{border:1px solid #3c5687;border-radius:12px;padding:.7rem;background:#14243d}.ai-competency-card{border-color:#77b7ff}.ai-competency-card__header,.unit-quality-card__header{display:flex;justify-content:space-between;gap:.5rem;align-items:flex-start}.ai-competency-card p,.unit-quality-card p,.lab-boundary p{margin:.3rem 0;color:#dbe5f8}.ai-competency-card small,.unit-quality-card small{color:#aabbd8}.quality-score{color:#9ff0c4;font-weight:700}.quality-dimension-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.35rem;margin:.5rem 0}.quality-dimension-grid span{padding:.35rem;border-radius:8px;background:rgba(159,240,196,.08);font-size:.75rem;color:#dbe5f8}.api-trace,.retrieval-result{margin-top:.7rem;border-color:#68d7a2}.retrieval-result{border-color:#d99cff}.lab-boundary{border-color:#ffd078;background:rgba(255,208,120,.08)}.lab-boundary strong{color:#ffe9b0}@media(max-width:760px){.ai-competency-grid,.unit-quality-grid{grid-template-columns:1fr}.quality-dimension-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}`;
const phase304StyleRules = `.experience-status{margin-top:.75rem;border:1px solid rgba(127,208,192,.28);border-radius:10px 3px 10px 3px;background:rgba(6,18,28,.32);overflow:hidden}.experience-status summary{display:flex;justify-content:space-between;gap:.8rem;align-items:center;padding:.65rem .75rem;cursor:pointer;color:#d5dfdc}.experience-status summary span{color:#9eb3b1;font-size:.72rem}.experience-status__current{display:grid;gap:.25rem;padding:.75rem;border-top:1px solid rgba(242,227,197,.12);background:rgba(127,208,192,.05)}.experience-status__current strong{color:#f2e3c5}.experience-status__current p{margin:.15rem 0;color:#c1d2cf;font-size:.82rem}.experience-status__current small{color:#9eb3b1}.experience-status__metrics{display:flex;flex-wrap:wrap;gap:.45rem;padding:.55rem .75rem;border-top:1px solid rgba(242,227,197,.12);color:#a9c2bf;font-size:.72rem}.experience-status__metrics span{padding:.28rem .45rem;border-radius:999px;background:rgba(117,168,217,.1)}.experience-status__metrics b{color:#f2e3c5}.project-independent{margin:.8rem 0;padding:.75rem;border:1px solid rgba(217,156,255,.42);border-radius:12px;background:rgba(217,156,255,.06)}.project-independent strong{color:#e7c4ff}.project-acceptance{border-left:3px solid #9ff0c4;padding:.55rem .7rem;background:rgba(159,240,196,.06);overflow-wrap:anywhere}@media(max-width:620px){.experience-status summary{display:grid}.experience-status__metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}}`;
const phase320StyleRules = `.audio-settings{margin:1rem 0;padding:.85rem;border:1px solid rgba(127,208,192,.34);border-radius:14px 4px 14px 4px;background:linear-gradient(130deg,rgba(18,55,61,.55),rgba(8,22,34,.42))}.audio-settings h3{margin:.25rem 0;color:#f2e3c5}.audio-settings__grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.55rem;margin:.65rem 0}.audio-setting{display:grid;grid-template-columns:7rem 1fr 3rem;align-items:center;gap:.45rem;padding:.42rem .55rem;border:1px solid rgba(242,227,197,.12);border-radius:9px;background:rgba(5,15,24,.35)}.audio-setting span{color:#d5dfdc;font-size:.78rem}.audio-setting input{padding:0;border:0;background:transparent}.audio-setting output{color:#9ff0c4;font:700 .72rem ui-monospace,monospace;text-align:right}.knowledge-toolbar{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:.8rem;align-items:end;margin:.8rem 0}.knowledge-toolbar label{margin:0}.tech-card__actions{display:flex;align-items:center;gap:.35rem}.tech-card__actions button{font-size:.62rem;padding:.35rem .5rem}.tech-card--favorite{border-color:#ffd078;box-shadow:0 0 0 2px rgba(255,208,120,.08)}.learning-review,.artifact-manager{margin:1rem 0;padding:.8rem;border:1px solid rgba(255,208,120,.28);border-radius:12px;background:rgba(255,208,120,.05)}.artifact-manager{border-color:rgba(127,208,192,.3);background:rgba(127,208,192,.04)}.learning-review ul,.artifact-manager ul{list-style:none;margin:.5rem 0 0;padding:0;display:grid;gap:.35rem}.learning-review li,.artifact-manager li{display:flex;justify-content:space-between;gap:.7rem;align-items:center;padding:.35rem .5rem;border-radius:8px;background:rgba(5,15,24,.3)}.learning-review li small,.artifact-manager li small{color:#9eb3b1;overflow-wrap:anywhere;text-align:right}.artifact-manager code{color:#9ff0c4}.novice-support{margin:1rem 0;padding:.85rem;border:1px solid rgba(119,183,255,.38);border-radius:14px 4px 14px 4px;background:linear-gradient(135deg,rgba(24,58,94,.42),rgba(8,22,34,.36))}.novice-support__decision{display:flex;gap:.45rem;flex-wrap:wrap;align-items:center}.novice-support__decision b{color:#9ff0c4}.novice-support__grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.55rem;margin:.6rem 0}.novice-support__grid section{padding:.55rem;border:1px solid rgba(242,227,197,.13);border-radius:9px;background:rgba(5,15,24,.26)}.novice-support__grid strong{color:#f2e3c5;font-size:.78rem}.novice-support__grid p{margin:.25rem 0;color:#dbe5f8;font-size:.8rem}.novice-support__feedback{border-left:3px solid #ffd078;padding:.55rem .7rem;background:rgba(255,208,120,.08);color:#ffe9b0}.novice-support__feedback code{color:#9ff0c4}.product-transition{animation:phase321-page-in .35s ease-out both}.page-motion-status{color:#9ff0c4;font-size:.72rem}.learning-event-strip{display:flex;flex-wrap:wrap;gap:.4rem;align-items:center;margin:.5rem 0;padding:.45rem .6rem;border-radius:8px;background:rgba(127,208,192,.06);color:#b7c8c5;font-size:.75rem}.learning-event-strip strong{color:#f2e3c5}@media(max-width:820px){.product-nav{overflow-x:auto;justify-content:flex-start;flex-wrap:nowrap}.product-nav button{display:block!important;flex:0 0 auto}}@media(max-width:680px){.knowledge-toolbar{grid-template-columns:1fr}.audio-settings__grid{grid-template-columns:1fr}.audio-setting{grid-template-columns:6.5rem 1fr 2.7rem}.novice-support__grid{grid-template-columns:1fr}}@media(max-width:420px){.audio-setting{grid-template-columns:1fr 1fr 2.5rem}.audio-setting span{font-size:.7rem}}.character-card[data-character-state="SUCCESS"] .character-art,.character-card[data-character-state="CELEBRATE"] .character-art{animation:phase320-celebrate .75s ease-in-out 2}.character-card[data-character-state="FAILURE"] .character-art{animation:phase320-shake .34s ease-in-out 2}.character-card[data-character-state="THINK"] .character-art,.character-card[data-character-state="HINT"] .character-art{animation:phase320-pulse 1.7s ease-in-out infinite}.world-map-pin[data-world-state="OPEN"] .world-map-pin__character{animation:phase320-walk 1.8s ease-in-out infinite}.world-map-pin[data-world-state="CLEARED"]{animation:phase320-unlock .7s ease-out}.map-node[data-status="AVAILABLE"]{animation:phase320-node-in .42s ease-out}.phase320-motion-event{animation:phase320-node-in .42s ease-out}@keyframes phase320-celebrate{0%,100%{transform:translateY(0) rotate(0)}35%{transform:translateY(-8px) rotate(-4deg)}70%{transform:translateY(-3px) rotate(4deg)}}@keyframes phase320-shake{0%,100%{transform:translateX(0)}30%{transform:translateX(-4px)}70%{transform:translateX(4px)}}@keyframes phase320-pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.04)}}@keyframes phase320-walk{0%,100%{transform:translateX(0)}50%{transform:translateX(3px)}}@keyframes phase320-unlock{from{filter:brightness(1.8);transform:scale(.98)}to{filter:brightness(1);transform:scale(1)}}@keyframes phase320-node-in{from{opacity:.2;transform:translateY(5px)}to{opacity:1;transform:translateY(0)}}@keyframes phase321-page-in{from{opacity:.35;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}@media(prefers-reduced-motion:reduce){.character-card .character-art,.world-map-pin[data-world-state="OPEN"] .world-map-pin__character,.map-node[data-status="AVAILABLE"],.product-transition{animation:none!important}}`;
const phase322StyleRules = `.phase322-action-card{margin:.75rem 0;border:1px solid rgba(104,215,162,.55);border-radius:14px 4px 14px 4px;padding:.85rem;background:linear-gradient(135deg,rgba(104,215,162,.12),rgba(35,55,94,.36));box-shadow:inset 3px 0 0 rgba(255,208,120,.75)}.phase322-action-card__header{display:flex;justify-content:space-between;gap:.8rem;align-items:center}.phase322-action-card__header b{color:#9ff0c4}.phase322-action-card p{margin:.45rem 0;color:#dbe5f8;line-height:1.5}.phase322-action-card__grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.55rem;margin-top:.65rem}.phase322-action-card__grid p{padding:.55rem;border:1px solid rgba(242,227,197,.13);border-radius:9px;background:rgba(5,15,24,.25);font-size:.82rem}.phase322-action-card__grid strong{color:#f2e3c5}.workflow-live-trace{margin:.75rem 0;border:1px solid rgba(119,183,255,.42);border-radius:12px;padding:.75rem;background:rgba(119,183,255,.06)}.workflow-live-trace ol{display:grid;gap:.4rem;padding-left:1.2rem}.workflow-live-trace li{display:grid;grid-template-columns:8rem 1fr;gap:.35rem;padding:.45rem;border-radius:8px;background:rgba(5,15,24,.3);font-size:.78rem}.workflow-live-trace li b{color:#9ff0c4}.workflow-live-trace li span{color:#f2e3c5}.workflow-live-trace li small{grid-column:1/-1;color:#a9c2bf;overflow-wrap:anywhere}@media(max-width:680px){.phase322-action-card__header,.phase322-action-card__grid{grid-template-columns:1fr;display:grid}.workflow-live-trace li{grid-template-columns:1fr}}`;
const phase323StyleRules = `.phase323-lesson-body{margin:.8rem 0;border:1px solid rgba(255,208,120,.48);border-radius:15px 4px 15px 4px;padding:.9rem;background:linear-gradient(135deg,rgba(255,208,120,.08),rgba(35,55,94,.3));box-shadow:inset 3px 0 0 rgba(119,183,255,.7)}.phase323-lesson-body__header{display:flex;justify-content:space-between;gap:.7rem;align-items:center}.phase323-lesson-body__header b{color:#ffe9b0}.phase323-lesson-body__grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.55rem;margin:.65rem 0}.phase323-lesson-body__grid section,.phase323-lesson-body__activity,.phase323-support-ladder{padding:.6rem;border:1px solid rgba(242,227,197,.14);border-radius:10px;background:rgba(5,15,24,.25)}.phase323-lesson-body strong,.phase323-support-ladder strong{color:#f2e3c5}.phase323-lesson-body p{margin:.3rem 0;color:#dbe5f8;line-height:1.5}.phase323-lesson-body ol{margin:.4rem 0;padding-left:1.2rem;color:#dbe5f8}.phase323-lesson-body li{margin:.25rem 0}.phase323-support-ladder{margin-top:.65rem;border-color:#68d7a2;background:rgba(104,215,162,.08)}.phase323-lesson-body[data-failure-level="SECOND_FAILURE"] .phase323-support-ladder{border-color:#ffd078}.phase323-lesson-body[data-failure-level="STUCK"] .phase323-support-ladder{border-color:#e17d62}.phase323-lesson-body[data-failure-level="COMPLETED"] .phase323-support-ladder{border-color:#d99cff}.phase323-scenario-guide{margin:.75rem 0;padding:.7rem;border:1px solid rgba(119,183,255,.38);border-radius:12px;background:rgba(119,183,255,.06)}.phase323-scenario-guide__grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.45rem}.phase323-scenario-guide p{margin:.25rem 0;color:#dbe5f8}.phase323-scenario-guide ol{margin:.3rem 0;padding-left:1.2rem;color:#dbe5f8}.phase323-scenario-guide code{color:#9ff0c4}@media(max-width:680px){.phase323-lesson-body__grid,.phase323-scenario-guide__grid{grid-template-columns:1fr}.phase323-lesson-body__header{display:grid}}`;
const REQUIRED_UNIT_IDS = PHASE32_STATUS_MATRIX.filter(row => row.status === "PLAYABLE_AND_VALIDATED").map(row => row.unitId);
const OPTIONAL_UNIT_IDS = PHASE32_STATUS_MATRIX.filter(row => row.status === "OPTIONAL").map(row => row.unitId);
function evaluateSemanticRule(rule: unknown, output: LabValue): boolean {
  const normalized = typeof rule === "string" && rule.trim() ? rule.trim() : "non_null";
  if (normalized === "non_null") return output !== null && output !== undefined;
  if (normalized === "number_nonnegative") return typeof output === "number" && Number.isFinite(output) && output >= 0;
  if (normalized === "array_nonempty") return Array.isArray(output) && output.length > 0;
  if (normalized.startsWith("field:")) {
    const field = normalized.slice("field:".length).trim();
    return Boolean(field) && isRecord(output) && output[field] !== undefined;
  }
  if (normalized.startsWith("equals:")) {
    try { return JSON.stringify(output) === JSON.stringify(JSON.parse(normalized.slice("equals:".length))); } catch { return false; }
  }
  return false;
}

export function createPhase32Shell(root: HTMLElement): void {
  const app = new Phase32Shell(root);
  app.renderLoading();
  void app.initialize();
}

class Phase32Shell {
  private readonly repository = new IndexedDbRepository();
  private readonly progress = new ProgressStore(this.repository, PHASE301_COURSE_UNITS);
  private readonly artifacts = new ArtifactStore(this.repository);
  private readonly save = new SaveRepository(this.repository);
  private readonly engine = createPhase32ExerciseEngine();
  private readonly loader = createPhase32ContentLoader();
  private readonly memory = new ScopedMemoryStore(this.repository);
  private readonly masteryChallenges = createMasteryChallengeRegistry(PHASE32_EXERCISE_REGISTRY);
  private readonly graduation = new GraduationValidator();
  private lessons: Phase32LessonContent[] = [];
  private selectedLessonId = "phase32-m0_ai_boundary";
  private selectedUnitId = "m0_ai_boundary";
  private progressSnapshot!: Awaited<ReturnType<ProgressStore["snapshot"]>>;
  private exercise!: ExerciseSnapshot<Phase32ExerciseOutput>;
  private phase: Phase = "LOADING";
  private lab: LabId = "workbench";
  private nav: NavId = "map";
  private labOutput = "";
  private workflowJson = JSON.stringify(createWorkflowTemplate("WF02"), null, 2);
  private projectOutput = "";
  private projectBundles: Partial<Record<ProjectId, string>> = {};
  private projectRunning = false;
  private exerciseJson = "";
  private exerciseFormInput: Phase32ExerciseInput = {};
  private lastExerciseInput: Phase32ExerciseInput = {};
  private masteryJson = "";
  private masteryMessage = "";
  private graduationMessage = "";
  private showTechnicalDetails = false;
  private lessonHintLevel = 0;
  private teachingMode: "GUIDED" | "ASSISTED" | "INDEPENDENT" = "GUIDED";
  private modeMessage = "";
  private reducedMotion = false;
  private audioSettings: Phase320AudioSettings = { ...PHASE320_DEFAULT_AUDIO_SETTINGS };
  private readonly audioManager = new Phase320AudioManager(this.audioSettings);
  private audioMessage = "本地生成音效 · 离线可用 · 不含外部版权音乐";
  private characterState: Phase320CharacterState = "IDLE";
  private characterEvent = "APP_READY";
  private noviceSupportMode: "NEXT" | "STUCK" | "ASK" | "AI_ERROR" | "SUCCESS" = "NEXT";
  private noviceSupportLevel = 0;
  private pageTransitionId = 0;
  private knowledgeQuery = "";
  private favoriteReferenceIds = new Set<string>();
  private wrongAnswerUnits: string[] = [];
  private storedArtifactRecords: Array<{ runId: string; name: string }> = [];
  private projectDrafts: Record<ProjectId, ProjectDraft> = {
    "work-brief": createProjectDraft("work-brief"),
    "python-cleaning": createProjectDraft("python-cleaning"),
    "local-agent": createProjectDraft("local-agent"),
  };
  private projectRuns: Partial<Record<ProjectId, ProjectWorkspaceRun>> = {};
  private projectIndependentRuns: Partial<Record<ProjectId, ProjectWorkspaceRun>> = {};
  private projectImported = new Set<ProjectId>();
  private agentState?: Awaited<ReturnType<AgentRuntime["run"]>>;
  private agentConfigDraft: Record<string, string> = {};
  private agentScenarioId: Phase323AgentScenario["id"] = "file-organizer";
  private pythonRuntime?: PythonRuntime;
  private pythonRunning = false;
  private pythonCodeDraft = 'print(input["value"] + 2)';
  private pythonInputDraft = '{"value":3}';
  private pythonFilesDraft = "{}";
  private readonly agentRuntime = new AgentRuntime(new ToolRegistry());
  private lastWorkflowResult?: Awaited<ReturnType<WorkflowRuntime["run"]>>;
  private workflowScenarioId: Phase323WorkflowScenario["id"] = "file-intake";
  private lastEvalReport?: { allPassed: boolean; cases: unknown[] };
  private evalDataset: Array<Record<string, unknown>> = [{
    caseId: "case-1",
    input: { values: [2, 3], task: "计算总和" },
    expected: 5,
    jsonSchema: { type: "number" },
    requiredFields: [],
    semanticRule: "number_nonnegative",
    expectedToolCalls: ["calculate"],
    expectedToolSequence: ["calculate"],
    permissionRequired: [],
    artifactNames: [],
  }];
  private backupMessage = "";
  private backupRaw = "";
  private harnessCheckpoint?: Awaited<ReturnType<HarnessRuntime["run"]>>["checkpoint"];
  private onboarding: Phase5OnboardingState = createPhase5Onboarding();
  private prologueIndex = 0;
  private completedBosses: Record<string, boolean> = {};
  private activeBossWorldId?: Phase5BossWorldId;
  private bossInstance?: Phase51BossChallengeInstance;
  private bossFormInput: Phase32ExerciseInput = {};
  private bossMessage = "";
  private profileDisplayName = "新手学习者";
  private learningRecordCounts = { attempts: 0, evidence: 0, artifacts: 0 };
  private error?: string;
  private desktopInfo?: Awaited<ReturnType<NonNullable<Window["agentVillageDesktop"]>["app"]["info"]>>;
  private selectedProjectDirectory?: { path: string; token: string };
  private desktopBackupCount = 0;
  private desktopBackupInFlight?: Promise<void>;
  private workshopTaskId = "meeting-brief";
  private workshopDraft: ProjectDraft = this.createWorkshopDraft();
  private workshopRun?: ProjectWorkspaceRun;
  private workshopPreviousRun?: ProjectWorkspaceRun;
  private workshopRunning = false;
  private workshopMessage = "";
  private workshopCompletedStepIds: string[] = [];

  constructor(private readonly root: HTMLElement) {}

  renderLoading(): void {
    this.root.innerHTML = `<style>${styles()}</style><main class="loading-shell"><div class="eyebrow">Agent 新手村 ${PHASE324_RELEASE_VERSION} · 桌面学习版</div><h1>正在加载你的第一条学习路线…</h1><p>先做一个小动作，再逐步理解背后的程序。</p><p data-testid="shell-state">LOADING</p></main>`;
  }

  async initialize(): Promise<void> {
    try {
      await this.repository.open();
      if (typeof window !== "undefined" && window.agentVillageDesktop) {
        this.desktopInfo = await window.agentVillageDesktop.app.info();
        window.agentVillageDesktop.onMenuAction(action => {
          if (action === "settings") { this.navigate("settings"); return; }
          if (action === "open-labs") { this.navigate("labs"); return; }
          if (action === "continue-learning") { this.navigate("task"); return; }
          if (action === "choose-project") { void this.chooseProjectDirectory(); return; }
          if (action === "export-backup") { void this.exportProductBackup(); return; }
          if (action === "import-backup") { void this.chooseDesktopBackup(); }
        });
      }
      const courseHistoryMigrated = await this.ensurePhase304CourseHistory();
      const product31Migrated = await this.ensurePhase310ProductMigration();
      const product32Migrated = await this.ensurePhase320ProductMigration();
      const product321Migrated = await this.ensurePhase321ProductMigration();
      const product322Migrated = await this.ensurePhase322ProductMigration();
      const product323Migrated = await this.ensurePhase323ProductMigration();
      const product324Migrated = await this.ensurePhase324ProductMigration();
      // All learner state uses the same repository. Touching the canonical save
      // record here makes the product-level save boundary explicit before any
      // lesson, lab, or project writes occur.
      const save = await this.save.get();
      this.reducedMotion = save.settings.reducedMotion === true;
      this.audioSettings = normalizePhase320AudioSettings(save.settings.audio);
      this.audioManager.update(this.audioSettings);
      const themeMigration = migratePhase324Settings(save.settings);
      if (themeMigration.changed) {
        save.migrationReceipts.push({ source: "agent-village-3.2.4-theme", attemptId: `theme-${themeMigration.nextTheme}`, migratedAt: new Date().toISOString(), historyKeys: ["settings.theme"] });
      }
      if (save.settings.productVersion !== PHASE324_PRODUCT_VERSION) {
        save.settings.productVersion = PHASE324_PRODUCT_VERSION;
        save.migrationReceipts.push({ source: "agent-village-3.2.4-product", attemptId: `product-${PHASE324_PRODUCT_VERSION}`, migratedAt: new Date().toISOString(), historyKeys: ["save/current", "project-workspace/", "event/", "evidence", "artifacts", "memory", "audio-settings", "course-quality", "phase322-novice-action-cards", "phase323-lesson-bodies", "phase323-scenarios", "settings.theme"] });
      } else if (product324Migrated) {
        save.migrationReceipts.push({ source: "agent-village-3.2.4-product-history", attemptId: `progress-${PHASE324_PRODUCT_VERSION}`, migratedAt: new Date().toISOString(), historyKeys: ["event/", "evidence", "artifacts", "project-workspace/", "audio-settings", "course-quality", "phase322-novice-action-cards", "phase323-lesson-bodies", "phase323-scenarios", "settings.theme"] });
      } else if (product323Migrated) {
        save.migrationReceipts.push({ source: "agent-village-3.2.3-product-history", attemptId: `progress-${PHASE323_PRODUCT_VERSION}`, migratedAt: new Date().toISOString(), historyKeys: ["event/", "evidence", "artifacts", "project-workspace/", "audio-settings", "course-quality", "phase322-novice-action-cards", "phase323-lesson-bodies", "phase323-scenarios"] });
      } else if (product322Migrated) {
        save.migrationReceipts.push({ source: "agent-village-3.2.2-product-history", attemptId: `progress-${PHASE322_PRODUCT_VERSION}`, migratedAt: new Date().toISOString(), historyKeys: ["event/", "evidence", "artifacts", "project-workspace/", "audio-settings", "course-quality", "phase322-novice-action-cards"] });
      } else if (product321Migrated) {
        save.migrationReceipts.push({ source: "agent-village-3.2.1-product-history", attemptId: `progress-${PHASE321_PRODUCT_VERSION}`, migratedAt: new Date().toISOString(), historyKeys: ["event/", "evidence", "artifacts", "project-workspace/", "audio-settings", "course-quality"] });
      } else if (product32Migrated) {
        save.migrationReceipts.push({ source: "agent-village-3.2-product-history", attemptId: `progress-${PHASE320_PRODUCT_VERSION}`, migratedAt: new Date().toISOString(), historyKeys: ["event/", "evidence", "artifacts", "project-workspace/", "audio-settings"] });
      }
      if (product31Migrated) {
        save.migrationReceipts.push({ source: "agent-village-3.1-product-history", attemptId: `progress-${PHASE310_PRODUCT_VERSION}`, migratedAt: new Date().toISOString(), historyKeys: ["event/", "evidence", "artifacts", "project-workspace/"] });
      }
      save.settings.audio = this.audioSettings as unknown as LabValue;
      save.settings.courseExperienceVersion = PHASE324_PRODUCT_VERSION;
      const savedPrologueIndex = Number(save.settings.prologueIndex);
      this.prologueIndex = Number.isInteger(savedPrologueIndex) ? Math.min(Math.max(savedPrologueIndex, 0), PHASE303_FIRST_STAGE_FLOW.length - 1) : 0;
      this.onboarding = readPhase5Onboarding(save.settings);
      if (save.settings.curriculumVersion !== PHASE304_CURRICULUM_VERSION) {
        save.settings.curriculumVersion = PHASE304_CURRICULUM_VERSION;
        save.migrationReceipts.push({ source: "agent-village-3.0.3-curriculum", attemptId: `curriculum-${PHASE304_CURRICULUM_VERSION}`, migratedAt: new Date().toISOString(), historyKeys: ["event/", "unitProgress", "lessonProgress", "evidence", "artifacts", "projects"] });
      } else if (courseHistoryMigrated) {
        save.migrationReceipts.push({ source: "agent-village-3.0.3-progress-history", attemptId: `progress-${PHASE304_CURRICULUM_VERSION}`, migratedAt: new Date().toISOString(), historyKeys: ["event/", "unitProgress", "lessonProgress", "projects"] });
      }
      this.profileDisplayName = save.profile.displayName;
      const storedAgentConfig = await this.repository.get("phase324-agent-config/current") as unknown as { draft?: unknown } | undefined
        ?? await this.repository.get("phase323-agent-config/current") as unknown as { draft?: unknown } | undefined
        ?? await this.repository.get("phase322-agent-config/current") as unknown as { draft?: unknown } | undefined;
      if (isRecord(storedAgentConfig?.draft)) {
        this.agentConfigDraft = Object.fromEntries(Object.entries(storedAgentConfig.draft).filter(([, value]) => typeof value === "string")) as Record<string, string>;
      }
      const storedWorkflowDraft = await this.repository.get("workflow-draft/phase324") as unknown as { graph?: WorkflowGraph } | undefined
        ?? await this.repository.get("workflow-draft/phase323") as unknown as { graph?: WorkflowGraph } | undefined
        ?? await this.repository.get("workflow-draft/phase32") as unknown as { graph?: WorkflowGraph } | undefined;
      if (storedWorkflowDraft?.graph) this.workflowJson = JSON.stringify(storedWorkflowDraft.graph, null, 2);
      const storedAgentScenario = await this.repository.get("phase324-agent-scenario/current") as unknown as { scenarioId?: unknown } | undefined
        ?? await this.repository.get("phase323-agent-scenario/current") as unknown as { scenarioId?: unknown } | undefined;
      if (typeof storedAgentScenario?.scenarioId === "string" && PHASE323_AGENT_SCENARIOS.some(item => item.id === storedAgentScenario.scenarioId)) this.agentScenarioId = storedAgentScenario.scenarioId as Phase323AgentScenario["id"];
      const storedWorkflowScenario = await this.repository.get("phase324-workflow-scenario/current") as unknown as { scenarioId?: unknown } | undefined
        ?? await this.repository.get("phase323-workflow-scenario/current") as unknown as { scenarioId?: unknown } | undefined;
      if (typeof storedWorkflowScenario?.scenarioId === "string" && PHASE323_WORKFLOW_SCENARIOS.some(item => item.id === storedWorkflowScenario.scenarioId)) this.workflowScenarioId = storedWorkflowScenario.scenarioId as Phase323WorkflowScenario["id"];
      const favoriteIds = Array.isArray(save.settings.favoriteReferenceIds) ? save.settings.favoriteReferenceIds.filter((item): item is string => typeof item === "string") : [];
      this.favoriteReferenceIds = new Set(favoriteIds);
      this.wrongAnswerUnits = [...new Set(save.attempts.reduce<string[]>((units, item) => { if (isRecord(item) && item.kind === "failure" && typeof item.unitId === "string") units.push(item.unitId); return units; }, []))];
      this.completedBosses = Object.fromEntries(save.achievements
        .filter(item => typeof item === "string" && item.startsWith("boss:defeated:"))
        .map(item => [String(item).slice("boss:defeated:".length), true]));
      this.learningRecordCounts = { attempts: save.attempts.length, evidence: save.evidence.length, artifacts: save.artifacts.length };
      await this.persistCanonicalSave(save);
      const savedPage = typeof save.settings.currentPage === "string" ? save.settings.currentPage : undefined;
      this.nav = this.readNavFromLocation() ?? (this.isNav(savedPage) ? savedPage : "map");
      this.lessons = await Promise.all(PHASE32_COURSE_MANIFEST.units.map(async unit => await this.loader.loadLesson(unit.lessonIds[0]))) as Phase32LessonContent[];
      await this.reloadProjectWorkspaces();
      await this.reloadArtifactManager();
      await this.loadWorkshopState();
      this.progressSnapshot = await this.progress.snapshot();
      this.exercise = this.engine.start(PHASE32_EXERCISE_REGISTRY[this.selectedUnitId].exerciseId);
      this.phase = "READY";
      this.render();
      window.addEventListener("popstate", () => {
        const next = this.readNavFromLocation();
        if (next) { this.nav = next; this.applyNavigation(); }
      });
    } catch (error) {
      this.phase = "ERROR";
      this.error = error instanceof Error ? error.message : String(error);
      this.root.innerHTML = `<style>${styles()}</style><main class="error-shell"><h1>完整学习产品不可用</h1><p data-testid="shell-state">ERROR</p><pre>${esc(this.error)}</pre></main>`;
    }
  }

  private async ensurePhase304CourseHistory(): Promise<boolean> {
    const key = PHASE304_PROGRESS_MIGRATION_KEY;
    if (await this.repository.get(key) !== undefined) return false;
    const previous303 = await this.repository.get("course-migration/agent-village-3.0.3") as unknown as { historicalEventIds?: unknown } | undefined;
    const previous302 = await this.repository.get("course-migration/agent-village-3.0.2") as unknown as { historicalEventIds?: unknown } | undefined;
    const previous301 = await this.repository.get("course-migration/agent-village-3.0.1") as unknown as { historicalEventIds?: unknown } | undefined;
    const eventIds = await this.repository.transaction(tx => tx.entries("event/").map(([eventKey, value]) => {
      const event = isRecord(value) && typeof value.id === "string" ? value.id : eventKey.slice("event/".length);
      return event;
    }));
    const historicalEventIds = [...new Set([
      ...(Array.isArray(previous303?.historicalEventIds) ? previous303.historicalEventIds.filter((item): item is string => typeof item === "string") : []),
      ...(Array.isArray(previous302?.historicalEventIds) ? previous302.historicalEventIds.filter((item): item is string => typeof item === "string") : []),
      ...(Array.isArray(previous301?.historicalEventIds) ? previous301.historicalEventIds.filter((item): item is string => typeof item === "string") : []),
      ...eventIds,
    ])];
    await this.repository.put(key, { schemaVersion: PHASE304_CURRICULUM_VERSION, historicalEventIds, migratedFrom: ["agent-village-3.0.3-curriculum-v1", "agent-village-3.0.2-curriculum-v1", "agent-village-3.0.1-curriculum-v1"] } as unknown as LabValue);
    return historicalEventIds.length > 0;
  }

  private async ensurePhase310ProductMigration(): Promise<boolean> {
    if (await this.repository.get(PHASE310_PROGRESS_MIGRATION_KEY) !== undefined) return false;
    const eventIds = await this.repository.transaction(tx => tx.entries("event/").map(([eventKey, value]) => {
      const event = isRecord(value) && typeof value.id === "string" ? value.id : eventKey.slice("event/".length);
      return event;
    }));
    await this.repository.put(PHASE310_PROGRESS_MIGRATION_KEY, {
      schemaVersion: PHASE310_PRODUCT_VERSION,
      migratedFrom: ["agent-village-3.0.4-curriculum-v1"],
      historicalEventIds: [...new Set(eventIds)],
      preserve: ["save/current", "project-workspace/", "event/", "evidence", "artifacts", "memory"],
    } as unknown as LabValue);
    return eventIds.length > 0;
  }

  private async ensurePhase320ProductMigration(): Promise<boolean> {
    if (await this.repository.get(PHASE320_PROGRESS_MIGRATION_KEY) !== undefined) return false;
    const eventIds = await this.repository.transaction(tx => tx.entries("event/").map(([eventKey, value]) => {
      const event = isRecord(value) && typeof value.id === "string" ? value.id : eventKey.slice("event/".length);
      return event;
    }));
    await this.repository.put(PHASE320_PROGRESS_MIGRATION_KEY, {
      schemaVersion: PHASE320_PRODUCT_VERSION,
      migratedFrom: [PHASE310_PRODUCT_VERSION, PHASE304_CURRICULUM_VERSION],
      historicalEventIds: [...new Set(eventIds)],
      preserve: ["save/current", "project-workspace/", "event/", "evidence", "artifacts", "memory", "audio-settings"],
    } as unknown as LabValue);
    return eventIds.length > 0;
  }

  private async ensurePhase321ProductMigration(): Promise<boolean> {
    if (await this.repository.get(PHASE321_PROGRESS_MIGRATION_KEY) !== undefined) return false;
    const eventIds = await this.repository.transaction(tx => tx.entries("event/").map(([eventKey, value]) => {
      const event = isRecord(value) && typeof value.id === "string" ? value.id : eventKey.slice("event/".length);
      return event;
    }));
    await this.repository.put(PHASE321_PROGRESS_MIGRATION_KEY, {
      schemaVersion: PHASE321_PRODUCT_VERSION,
      migratedFrom: [PHASE320_PRODUCT_VERSION],
      historicalEventIds: [...new Set(eventIds)],
      preserve: ["save/current", "project-workspace/", "event/", "evidence", "artifacts", "memory", "audio-settings", "course-quality"],
      courseIdsPreserved: PHASE301_COURSE_UNITS.map(unit => unit.unitId),
    } as unknown as LabValue);
    return eventIds.length > 0;
  }

  private async ensurePhase322ProductMigration(): Promise<boolean> {
    if (await this.repository.get(PHASE322_PROGRESS_MIGRATION_KEY) !== undefined) return false;
    const eventIds = await this.repository.transaction(tx => tx.entries("event/").map(([eventKey, value]) => {
      const event = isRecord(value) && typeof value.id === "string" ? value.id : eventKey.slice("event/".length);
      return event;
    }));
    await this.repository.put(PHASE322_PROGRESS_MIGRATION_KEY, {
      schemaVersion: PHASE322_PRODUCT_VERSION,
      migratedFrom: [PHASE321_PRODUCT_VERSION],
      historicalEventIds: [...new Set(eventIds)],
      preserve: ["save/current", "project-workspace/", "event/", "evidence", "artifacts", "memory", "audio-settings", "course-quality", "phase322-novice-action-cards"],
      courseIdsPreserved: PHASE301_COURSE_UNITS.map(unit => unit.unitId),
    } as unknown as LabValue);
    return eventIds.length > 0;
  }

  private async ensurePhase323ProductMigration(): Promise<boolean> {
    if (await this.repository.get(PHASE323_PROGRESS_MIGRATION_KEY) !== undefined) return false;
    const eventIds = await this.repository.transaction(tx => tx.entries("event/").map(([eventKey, value]) => {
      const event = isRecord(value) && typeof value.id === "string" ? value.id : eventKey.slice("event/".length);
      return event;
    }));
    await this.repository.put(PHASE323_PROGRESS_MIGRATION_KEY, {
      schemaVersion: PHASE323_PRODUCT_VERSION,
      migratedFrom: [PHASE322_PRODUCT_VERSION],
      historicalEventIds: [...new Set(eventIds)],
      preserve: ["save/current", "project-workspace/", "event/", "evidence", "artifacts", "memory", "audio-settings", "course-quality", "phase322-novice-action-cards", "phase323-lesson-bodies", "phase323-scenarios"],
      courseIdsPreserved: PHASE301_COURSE_UNITS.map(unit => unit.unitId),
    } as unknown as LabValue);
    return eventIds.length > 0;
  }

  private async ensurePhase324ProductMigration(): Promise<boolean> {
    if (await this.repository.get(PHASE324_PROGRESS_MIGRATION_KEY) !== undefined) return false;
    const eventIds = await this.repository.transaction(tx => tx.entries("event/").map(([eventKey, value]) => {
      const event = isRecord(value) && typeof value.id === "string" ? value.id : eventKey.slice("event/".length);
      return event;
    }));
    await this.repository.put(PHASE324_PROGRESS_MIGRATION_KEY, {
      schemaVersion: PHASE324_PRODUCT_VERSION,
      migratedFrom: [PHASE323_PRODUCT_VERSION],
      historicalEventIds: [...new Set(eventIds)],
      preserve: ["save/current", "project-workspace/", "event/", "evidence", "artifacts", "memory", "audio-settings", "course-quality", "phase322-novice-action-cards", "phase323-lesson-bodies", "phase323-scenarios", "settings.theme"],
      courseIdsPreserved: PHASE301_COURSE_UNITS.map(unit => unit.unitId),
      theme: "village-warm",
    } as unknown as LabValue);
    return eventIds.length > 0;
  }

  private createWorkshopDraft(): ProjectDraft {
    const draft = repairWorkBriefDraft(createProjectDraft("work-brief"));
    draft.config.goal = "整理会议记录、项目进展和每周更新，生成工作简报与待办清单";
    draft.config.outputSchema = ["summary", "facts", "unknowns", "next_steps"];
    draft.config.constraints = ["只使用资料事实", "未知项必须标记", "保留来源"];
    draft.config.format = "brief";
    draft.inputs.sources = WORK_BRIEF_SOURCES.filter(source => !source.path.endsWith("output_template.md")).map(source => ({ ...source }));
    return draft;
  }

  private async loadWorkshopState(): Promise<void> {
    const stored = await this.repository.get("phase31-workshop/current") as unknown as {
      taskId?: unknown;
      draft?: ProjectDraft;
      run?: ProjectWorkspaceRun;
      previousRun?: ProjectWorkspaceRun;
      message?: unknown;
      completedStepIds?: unknown;
    } | undefined;
    if (!stored?.draft || stored.draft.projectId !== "work-brief") {
      this.workshopDraft = this.createWorkshopDraft();
    } else {
      this.workshopDraft = structuredClone(stored.draft);
    }
    if (typeof stored?.taskId === "string" && PHASE310_WORKSHOP_TASKS.some(task => task.id === stored.taskId)) this.workshopTaskId = stored.taskId;
    if (stored?.run) this.workshopRun = structuredClone(stored.run);
    if (stored?.previousRun) this.workshopPreviousRun = structuredClone(stored.previousRun);
    if (typeof stored?.message === "string") this.workshopMessage = stored.message;
    if (Array.isArray(stored?.completedStepIds)) this.workshopCompletedStepIds = stored.completedStepIds.filter((item): item is string => typeof item === "string");
    // The daily task is the learner-facing entry point to Project A. It shares
    // the same draft and persisted run as the project center, so work is never
    // lost by moving between 今日学习 and 我的项目.
    if (!this.projectRuns["work-brief"] && this.workshopRun) this.projectRuns["work-brief"] = structuredClone(this.workshopRun);
    if (this.workshopRun) this.projectDrafts["work-brief"] = structuredClone(this.workshopRun.draft);
  }

  private async persistWorkshopState(): Promise<void> {
    const payload = {
      schemaVersion: PHASE310_PRODUCT_VERSION,
      taskId: this.workshopTaskId,
      draft: this.workshopDraft,
      ...(this.workshopRun ? { run: this.workshopRun } : {}),
      ...(this.workshopPreviousRun ? { previousRun: this.workshopPreviousRun } : {}),
      message: this.workshopMessage,
      completedStepIds: this.workshopCompletedStepIds,
      updatedAt: new Date().toISOString(),
    };
    // Project runtime records contain optional diagnostic fields. Normalize at
    // the IndexedDB boundary so an undefined optional value cannot leave the
    // native transaction waiting on a failed structured write.
    await this.repository.put("phase31-workshop/current", JSON.parse(JSON.stringify(payload)) as unknown as LabValue);
  }

  private get lesson(): Phase32LessonContent {
    return this.lessons.find(item => item.lessonId === this.selectedLessonId) ?? this.lessons[0];
  }

  private isNav(value: unknown): value is NavId {
    return ["map", "task", "dictionary", "labs", "projects", "achievements", "settings"].includes(String(value));
  }

  private readNavFromLocation(): NavId | undefined {
    if (typeof window === "undefined") return undefined;
    const value = window.location.hash.replace(/^#/u, "");
    return this.isNav(value) ? value : undefined;
  }

  private navigate(next: NavId, push = true): void {
    this.nav = next;
    if (typeof window !== "undefined" && push) window.history.pushState({ nav: next }, "", `#${next}`);
    this.applyNavigation();
    // Route changes are in-place view switches, so they do not call render().
    // Start the same observable transition here instead of only animating full
    // state renders; this keeps navigation feedback consistent with button and
    // map interactions without changing the page architecture.
    this.playPageTransition();
    void this.persistCurrentPage();
  }

  private applyNavigation(): void {
    this.root.querySelectorAll<HTMLElement>("[data-view]").forEach(view => {
      view.hidden = view.dataset.view !== this.nav;
      view.setAttribute("aria-hidden", String(view.hidden));
    });
    this.root.querySelectorAll<HTMLButtonElement>("[data-nav]").forEach(button => {
      const active = button.dataset.nav === this.nav;
      button.classList.toggle("active", active);
      button.classList.toggle("ghost", !active);
      button.setAttribute("aria-current", active ? "page" : "false");
    });
    this.root.querySelector<HTMLElement>("[data-testid=primary-view]")?.setAttribute("data-primary-view", this.nav);
  }

  private applyLabNavigation(): void {
    this.root.querySelectorAll<HTMLButtonElement>("[data-lab]").forEach(button => {
      const active = button.dataset.lab === this.lab;
      button.classList.toggle("active", active);
      button.classList.toggle("ghost", !active);
    });
  }

  private labLabel(id: LabId): string {
    return ({ workbench: "今日工坊", course: "课程练习", api: "API", python: "Python", agent: "Agent Studio", retrieval: "检索", workflow: "Workflow Studio", skill: "Skill", mcp: "MCP", context: "Context", memory: "Memory", harness: "Harness", evals: "Evals" } as Record<LabId, string>)[id];
  }

  private async persistCurrentPage(): Promise<void> {
    try {
      const save = await this.save.get();
      save.settings.currentPage = this.nav;
      await this.persistCanonicalSave(save);
    } catch {
      // Routing must remain usable even if a browser storage implementation is unavailable.
    }
  }

  private async persistCanonicalSave(save: Awaited<ReturnType<SaveRepository["get"]>>): Promise<void> {
    await this.save.put(save);
    this.learningRecordCounts = { attempts: save.attempts.length, evidence: save.evidence.length, artifacts: save.artifacts.length };
    await this.writeDesktopAutoBackup();
  }

  private setCharacterState(state: Phase320CharacterState, event: string): void {
    this.characterState = state;
    this.characterEvent = event;
  }

  private playSound(sound: Phase320SoundId, state?: Phase320CharacterState, event?: string): void {
    if (sound === "ui" && !this.audioSettings.muted && this.audioSettings.bgmVolume > 0) this.audioManager.startAmbient();
    const receipt = this.audioManager.play(sound);
    if (state) this.setCharacterState(state, event ?? `AUDIO_${sound.toUpperCase()}`);
    this.audioMessage = `声音反馈：${sound} · ${receipt.status} · ${receipt.at}`;
  }

  private renderAudioSettings(): string {
    const volume = (key: Phase320AudioChannel, label: string): string => `<label class="audio-setting"><span>${label}</span><input type="range" min="0" max="1" step="0.01" value="${this.audioSettings[key].toFixed(2)}" data-audio-setting="${key}" aria-label="${label}"><output>${Math.round(this.audioSettings[key] * 100)}%</output></label>`;
    return `<section class="audio-settings" data-testid="audio-settings"><div class="section-heading"><div><span class="eyebrow">OFFLINE AUDIO</span><h3>声音与动效</h3></div><span class="small">无需联网 · 设置写入本地存档</span></div><p class="small">声音由浏览器本地生成短音调，用于提示运行、成功和失败；不下载或调用外部音乐。</p><div class="audio-settings__grid">${volume("masterVolume", "总音量")}${volume("bgmVolume", "背景音预览")}${volume("uiVolume", "界面提示")}${volume("runVolume", "运行提示")}${volume("successVolume", "成功反馈")}${volume("failureVolume", "失败反馈")}${volume("voiceVolume", "伙伴提示")}</div><div class="actions"><label class="setting-toggle"><input type="checkbox" data-audio-setting="muted" ${this.audioSettings.muted ? "checked" : ""}>静音</label><label class="setting-toggle"><input type="checkbox" data-audio-setting="autoSave" ${this.audioSettings.autoSave ? "checked" : ""}>自动保存声音设置</label><button type="button" class="ghost" data-action="preview-audio" data-audio-type="bgm">试听背景音</button><button type="button" class="ghost" data-action="preview-audio" data-audio-type="success">试听成功</button><button type="button" class="ghost" data-action="preview-audio" data-audio-type="failure">试听失败</button></div><p data-testid="audio-status" class="status-line">${esc(this.audioMessage)}</p></section>`;
  }

  private async setAudioSetting(key: string, rawValue: string | boolean): Promise<void> {
    if (!(key in this.audioSettings)) return;
    const next = { ...this.audioSettings } as Record<string, unknown>;
    if (key === "muted" || key === "autoSave") next[key] = rawValue === true || rawValue === "true";
    else next[key] = Number(rawValue);
    this.audioSettings = normalizePhase320AudioSettings(next);
    this.audioManager.update(this.audioSettings);
    if (this.audioSettings.muted || this.audioSettings.bgmVolume <= 0) this.audioManager.stopAmbient();
    this.audioMessage = `${key} 已更新 · ${this.audioSettings.autoSave ? "已保存到本地存档" : "仅本次运行有效"}`;
    if (this.audioSettings.autoSave || key === "autoSave") {
      const save = await this.save.get();
      save.settings.audio = this.audioSettings as unknown as LabValue;
      await this.persistCanonicalSave(save);
    }
    this.render();
  }

  private async writeDesktopAutoBackup(): Promise<void> {
    const backups = typeof window !== "undefined" ? window.agentVillageDesktop?.backups : undefined;
    if (!backups) return;
    const write = async (): Promise<void> => {
      try {
        const raw = await this.createProductBackup();
        const result = await backups.writeLatest(raw);
        this.desktopBackupCount = (await backups.list()).length;
        this.backupMessage = `AUTO_BACKUP_SAVED · ${result.path}`;
      } catch (error) {
        // A failed native backup must not roll back a save that has already
        // committed to the canonical repository. The visible status gives the
        // learner a concrete recovery signal without hiding the saved state.
        this.backupMessage = `AUTO_BACKUP_FAILED · ${error instanceof Error ? error.message : String(error)}`;
      }
    };
    const previous = this.desktopBackupInFlight ?? Promise.resolve();
    const next = previous.catch(() => undefined).then(write);
    this.desktopBackupInFlight = next;
    await next;
  }

  private async reloadProjectWorkspaces(): Promise<void> {
    const storedProjects = await loadProjectWorkspaces(this.repository);
    this.projectRuns = {};
    this.projectIndependentRuns = {};
    this.projectBundles = {};
    this.projectImported.clear();
    for (const projectId of Object.keys(this.projectDrafts) as ProjectId[]) {
      const stored = storedProjects[projectId];
      if (!stored) {
        this.projectDrafts[projectId] = createProjectDraft(projectId);
        continue;
      }
      this.projectDrafts[projectId] = stored.draft;
      if (stored.run) {
        this.projectRuns[projectId] = stored.run;
        if (stored.run.result.importVerificationId) this.projectImported.add(projectId);
      }
      if (stored.independentRun) this.projectIndependentRuns[projectId] = stored.independentRun;
      if (stored.bundle) this.projectBundles[projectId] = JSON.stringify(stored.bundle);
    }
  }

  private async reloadArtifactManager(): Promise<void> {
    const records = await this.artifacts.list();
    this.storedArtifactRecords = records.map(record => ({ runId: record.runId, name: record.name })).slice(-24).reverse();
  }

  private completedUnitCount(): number {
    return REQUIRED_UNIT_IDS.filter(unitId => ["COMPLETED", "MASTERED"].includes(this.progressSnapshot.states[unitId])).length;
  }

  private completedOptionalUnitCount(): number {
    return OPTIONAL_UNIT_IDS.filter(unitId => ["COMPLETED", "MASTERED"].includes(this.progressSnapshot.states[unitId])).length;
  }

  private nextAvailableLesson(): Phase32LessonContent {
    return this.lessons.find(item => ["IN_PROGRESS", "AVAILABLE"].includes(this.progressSnapshot.states[item.unitId] ?? "LOCKED")) ?? this.lesson;
  }

  private renderHomeDashboard(): string {
    const total = REQUIRED_UNIT_IDS.length;
    const completed = this.completedUnitCount();
    const optionalCompleted = this.completedOptionalUnitCount();
    const optionalTotal = OPTIONAL_UNIT_IDS.length;
    const percentage = Math.round((completed / total) * 100);
    const next = this.nextAvailableLesson();
    const nextState = this.progressSnapshot.states[next.unitId] ?? "LOCKED";
    const recent = this.progressSnapshot.achievements.slice(-3);
    const bosses = Object.values(this.completedBosses).filter(Boolean).length;
    const entrance = PHASE4_WORLD_ART_REGISTRY[0];
    return `<section class="home-dashboard scene-hero" data-testid="home-dashboard">
      <div class="scene-hero__art"><img src="${phase4WorldPath(entrance)}" alt="AI 启蒙营的日出营地" loading="eager" decoding="async" /><div class="scene-hero__veil"></div><span class="scene-hero__coordinates">WORLD 01 / ENTRY CAMP</span></div>
      <div class="scene-hero__content"><div class="home-dashboard__intro"><div><span class="eyebrow">AGENT NEWBIE VILLAGE · PHASE 5.0 · OFFLINE ADVENTURE</span><h2>把一个想法，带过八个世界</h2><p>从目标、资料和验证开始，沿着一条真实路线做出可以解释、可以修复、可以导出的 AI 工作流。</p></div><div class="offline-badge" data-testid="offline-status"><span></span>本地 MockProvider · 不需要 API Key</div></div>
        <div class="scene-hero__actions"><button type="button" data-action="continue-learning">继续冒险 · ${esc(next.title)}</button><button type="button" class="ghost" data-action="open-route">查看世界地图</button></div>
        <div class="home-dashboard__grid"><section class="route-card route-card--progress"><div class="route-card__label">主线航线</div><strong data-testid="home-progress">${completed}/${total}</strong><span class="route-card__unit">主线 Unit</span><div class="overall-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percentage}"><span style="width:${percentage}%"></span></div><small>${percentage}% · 选修 ${optionalCompleted}/${optionalTotal}</small></section><section class="route-card route-card--today" data-testid="today-task-card"><div class="route-card__label">今日学习 · 第一次成功</div><strong>整理资料，生成工作简报</strong><p>${this.workshopRun?.result.status === "COMPLETED" ? "已有一份真实本地作品；可以修改要求再运行比较。" : "20—30 分钟完成一个有来源、有待办、有运行记录的作品。"}</p><button type="button" data-action="start-daily-task">开始今日任务</button></section><section class="route-card route-card--current"><div class="route-card__label">当前位置 · ${esc(this.selectedUnitId)}</div><strong>${esc(this.lesson?.title ?? "选择一个 Unit")}</strong><p>${esc(nextState === "FAILED" ? "有一条失败证据等待你处理。" : nextState === "COMPLETED" || nextState === "MASTERED" ? "可以继续下一关或发起独立迁移挑战。" : "从地图上的第一个开放节点开始。")}</p></section></div>
        ${this.renderExperienceStatus()}
        <div class="home-dashboard__footer"><span>最近成就：${esc(recent.length ? recent.join(" · ") : "第一条证据等你留下")}</span><span>Boss ${bosses}/8 · 运行记录 ${this.learningRecordCounts.evidence} · ${PHASE5_CONTENT_METADATA.CONTENT_VERSION}</span></div>
      </div>
    </section>`;
  }

  private renderExperienceStatus(): string {
    const pageLabels: Record<NavId, string> = { map: "世界地图", task: "今日学习", dictionary: "词典", labs: "实践工坊", projects: "我的项目", achievements: "成长档案", settings: "设置" };
    const activeSurface = this.nav === "projects" ? "projects" : this.nav === "settings" ? "save-restore" : this.nav === "labs" ? (this.lab === "agent" ? "agent-studio" : this.lab === "workflow" ? "workflow-studio" : "first-stage") : "first-stage";
    const surface = PHASE304_EXPERIENCE_SURFACES.find(item => item.id === activeSurface) ?? PHASE304_EXPERIENCE_SURFACES[0];
    const desktop = this.desktopInfo ? `桌面运行 · ${this.desktopInfo.arch}` : "浏览器兼容模式";
    return `<details class="experience-status" data-testid="experience-status"><summary><strong>学习工作台状态</strong><span>${esc(pageLabels[this.nav])} · ${esc(desktop)} · ${this.learningRecordCounts.evidence} 条证据</span></summary><div class="experience-status__current"><span class="eyebrow">当前闭环 · ${esc(surface.label)}</span><strong>${esc(surface.learnerAction)}</strong><p>你会看到：${esc(surface.evidence)}</p><small>边界：${esc(surface.boundary)}</small></div><div class="experience-status__metrics"><span>尝试 <b>${this.learningRecordCounts.attempts}</b></span><span>证据 <b>${this.learningRecordCounts.evidence}</b></span><span>作品 <b>${this.learningRecordCounts.artifacts}</b></span><span>自动备份 <b>${this.desktopInfo ? (this.desktopBackupCount ? "已连接" : "准备中") : "本地存档"}</b></span></div></details>`;
  }

  private renderTechReferences(): string {
    const query = this.knowledgeQuery.trim().toLocaleLowerCase();
    const entries = TECH_REFERENCE_REGISTRY.filter(entry => !query || [entry.id, entry.officialName, entry.category, ...entry.stableConcepts, ...entry.relatedUnits].join(" ").toLocaleLowerCase().includes(query));
    if (!entries.length) return `<p class="empty-state" data-testid="knowledge-empty">没有匹配概念；换一个词试试。</p>`;
    return entries.map(entry => { const favorite = this.favoriteReferenceIds.has(entry.id); return `<article class="tech-card ${favorite ? "tech-card--favorite" : ""}" data-tech-id="${esc(entry.id)}"><div class="tech-card__header"><strong>${esc(entry.officialName)}</strong><div class="tech-card__actions"><span class="status-pill">${esc(entry.lifecycleStatus)}</span><button type="button" class="ghost" data-action="toggle-favorite-reference" data-reference-id="${esc(entry.id)}" aria-label="${favorite ? "取消收藏" : "收藏"}${esc(entry.officialName)}">${favorite ? "★ 已收藏" : "☆ 收藏"}</button></div></div><p>${esc(entry.stableConcepts.join(" · "))}</p><small>${esc(entry.version)} · 关联 ${entry.relatedUnits.length} 个 Unit · 仅作教学参考，不是启动依赖</small></article>`; }).join("");
  }

  private renderLearningReview(): string {
    const items = this.wrongAnswerUnits.map(unitId => {
      const lesson = this.lessons.find(item => item.unitId === unitId);
      return `<li><button type="button" class="ghost" data-action="review-wrong-answer" data-unit-id="${esc(unitId)}">${esc(lesson?.title ?? unitId)}</button><small>${esc(unitId)} · 失败证据保留在 Trace 和存档中</small></li>`;
    }).join("");
    return `<section class="learning-review" data-testid="wrong-answer-review"><div class="section-heading"><div><span class="eyebrow">REPAIR QUEUE</span><h3>错题复习</h3></div><span class="status-pill">${this.wrongAnswerUnits.length} 个待复习</span></div><p class="small">失败不是扣分：它记录了你下一次应该先检查的地方。点击一个单元，回到原练习重新运行。</p>${items ? `<ul>${items}</ul>` : `<p class="empty-state">还没有失败记录；第一次运行遇到问题时，这里会出现可回到原关卡的入口。</p>`}</section>`;
  }

  private renderArtifactManager(): string {
    const rows = this.storedArtifactRecords.slice(0, 10).map(record => `<li><code>${esc(record.name)}</code><small>${esc(record.runId)}</small></li>`).join("");
    return `<section class="artifact-manager" data-testid="artifact-manager"><div class="section-heading"><div><span class="eyebrow">ARTIFACT MANAGER</span><h3>作品管理器</h3></div><span class="status-pill">${this.learningRecordCounts.artifacts} 个产物</span></div><p class="small">这里列出由 Runtime 生成的产物记录；项目页还能继续编辑、独立验收和导出作品。</p>${rows ? `<ul>${rows}</ul>` : `<p class="empty-state">完成一次真实运行后，产物会出现在这里。</p>`}</section>`;
  }

  private async toggleFavoriteReference(id: string): Promise<void> {
    if (!id) return;
    if (this.favoriteReferenceIds.has(id)) this.favoriteReferenceIds.delete(id);
    else this.favoriteReferenceIds.add(id);
    const save = await this.save.get();
    save.settings.favoriteReferenceIds = [...this.favoriteReferenceIds] as unknown as LabValue;
    await this.persistCanonicalSave(save);
    this.render();
  }

  private reviewWrongAnswer(unitId: string): void {
    const lesson = this.lessons.find(item => item.unitId === unitId);
    if (!lesson) return;
    this.selectedLessonId = lesson.lessonId;
    this.selectedUnitId = lesson.unitId;
    this.exercise = this.engine.start(PHASE32_EXERCISE_REGISTRY[unitId].exerciseId);
    this.setCharacterState("THINK", "WRONG_ANSWER_REVIEW");
    this.navigate("task");
    this.render();
  }

  private renderAiCompetencyGrid(): string {
    return `<section class="ai-competency-section" data-testid="ai-competency-grid"><div class="section-heading"><div><span class="eyebrow">3.0.4 AI 应用能力地图</span><h3>从基础调用到可维护 Agent</h3></div><span class="small">每项能力都标出状态、前置、实践产物和边界；动态工具只作为可更新参考。</span></div><div class="ai-competency-grid">${PHASE303_AI_COMPETENCIES.map(item => `<article class="ai-competency-card" data-competency-id="${esc(item.id)}"><div class="ai-competency-card__header"><strong>${esc(item.title)}</strong><span class="status-pill">${esc(item.status)}</span></div><p>${esc(item.plainLanguage)}</p><small>前置：${esc(item.prerequisiteUnitIds.join("、") || "无")}</small><br><small>关联：${esc(item.unitIds.join("、"))} · ${esc(item.freshness)}</small><p><strong>实践：</strong>${esc(item.practice)}</p><p><strong>产物：</strong>${esc(item.artifact)}</p><p class="small"><strong>边界：</strong>${esc(item.boundary)}</p><small>参考：${esc(item.sourceReference)}</small></article>`).join("")}</div></section>`;
  }

  private renderFeedbackScene(): string {
    const unitState = this.progressSnapshot.states[this.selectedUnitId] ?? "LOCKED";
    const exerciseState = this.exercise?.state.status;
    const world = WORLD_REGISTRY.find(item => item.unitIds.includes(this.selectedUnitId));
    const art = PHASE4_WORLD_ART_REGISTRY.find(item => item.worldId === world?.worldId);
    const completed = exerciseState === "COMPLETED" || unitState === "COMPLETED" || unitState === "MASTERED";
    const failed = exerciseState === "FAILED" || unitState === "FAILED";
    const state = failed ? "REPAIR" : completed ? (unitState === "MASTERED" ? "MASTERY" : "SUCCESS") : "READY";
    const characterId = failed ? "xiaohei" : "peipei";
    const actionId = failed ? "xiaohei_warning" : completed ? "peipei_celebrate" : "peipei_encourage";
    const errorTeaching = phase5ErrorTeaching(this.selectedUnitId);
    const title = failed ? "先修复，再前进" : completed ? (unitState === "MASTERED" ? "独立迁移已验证" : "这一关完成了") : "把证据带进下一步";
    const body = failed ? `小黑：${errorTeaching.observation} 修复后必须再次验证。` : completed ? "完成状态来自 Unit validator 和本地学习状态，不是点击动画。" : "每一次输入都会留下可观察的运行结果，必要时可以回到地图。";
    return `<section class="learning-feedback learning-feedback--${state.toLowerCase()}" data-testid="learning-feedback" data-feedback-state="${state}"><div class="learning-feedback__copy"><span class="eyebrow">${failed ? "先修复" : completed ? "成长反馈" : "证据优先"}</span><h3>${title}</h3><p>${body}</p><small>${esc(world?.title ?? "当前路线")} · ${failed ? `现象：${errorTeaching.symptom} · 诊断：${errorTeaching.debugging}` : completed ? "实际完成状态" : "等待运行"}</small></div><div class="learning-feedback__characters"><img src="${phase4CharacterActionPath(characterId, actionId)}" alt="${characterId === "peipei" ? "培培" : "小黑"}" loading="eager" decoding="async" /><span class="learning-feedback__spark" aria-hidden="true">${failed ? "!" : completed ? "✦" : "→"}</span></div>${art ? `<div class="learning-feedback__boss"><img src="${phase4BossPath(art)}" alt="${esc(art.bossName)}" loading="lazy" decoding="async" /><span>${completed ? "BOSS DEFEATED" : "终点守卫"}</span></div>` : ""}</section>`;
  }

  private renderCharacterActionShowcase(): string {
    return `<section class="character-action-showcase" data-testid="character-action-showcase"><div class="section-heading"><div><span class="eyebrow">CHARACTER MOTION LIBRARY</span><h3>伙伴动作图鉴</h3></div><span class="small">16 个动作 · 每个动作是独立透明文件</span></div><div class="character-action-showcase__grid">${PHASE4_CHARACTER_REGISTRY.flatMap(character => character.actions.map(action => `<figure class="character-action-tile" data-character-action="${esc(action.actionId)}"><div><img src="${phase4CharacterActionPath(character.characterId, action.actionId)}" alt="${esc(`${character.name} · ${action.label}`)}" loading="eager" decoding="async" /></div><figcaption><strong>${esc(character.name)} · ${esc(action.label)}</strong><small>${esc(action.expression)}</small></figcaption></figure>`)).join("")}</div></section>`;
  }

  private renderNoviceSupport(review: Phase321UnitReview, status: string): string {
    const feedback = this.noviceSupportMode === "STUCK"
      ? (this.noviceSupportLevel >= 3 ? review.independentChallenge : this.noviceSupportLevel >= 2 ? review.failureRepair : review.stuckRecovery)
      : this.noviceSupportMode === "ASK"
        ? review.askTemplate
        : this.noviceSupportMode === "AI_ERROR"
          ? review.aiMistakeHandling
          : this.noviceSupportMode === "SUCCESS"
            ? `你已经看到真实结果。下一步：${review.nextStep}`
            : review.handsOnAction;
    const statusLabel = status === "FAILED" ? "现在先定位失败，再做一个最小修改。" : status === "COMPLETED" ? "先解释你看到的结果，再进入独立挑战。" : "一次只做一个动作；完成后再减少提示。";
    return `<section class="novice-support" data-testid="novice-support" data-support-mode="${this.noviceSupportMode}" data-support-level="${this.noviceSupportLevel}"><div class="novice-support__decision"><span class="eyebrow">3.2.1 新手支架 · ${this.noviceSupportMode === "NEXT" ? "下一步" : this.noviceSupportMode === "STUCK" ? "卡住救援" : this.noviceSupportMode === "ASK" ? "提问模板" : this.noviceSupportMode === "AI_ERROR" ? "AI 错误处理" : "成功迁移"}</span><b data-testid="course-decision">${review.decision}</b><span class="small">${esc(review.decisionReason)}</span></div><div class="novice-support__grid"><section><strong>为什么现在学</strong><p>${esc(review.why)}</p></section><section><strong>生活中的对应物</strong><p>${esc(review.everydayExample)}</p></section><section><strong>第一次只做什么</strong><p>${esc(review.handsOnAction)}</p></section><section><strong>先认识一个词</strong><p><b>${esc(review.firstTerm)}</b></p></section><section><strong>小白常见误区</strong><p>${esc(review.misconception)}</p></section><section><strong>运行后看什么</strong><p>${esc(review.observableResult)}</p></section></div><p class="novice-support__feedback" data-testid="novice-support-feedback"><strong>${esc(statusLabel)}</strong><br>${esc(feedback)}</p><div class="actions"><button type="button" class="ghost" data-action="novice-stuck">我不知道下一步</button><button type="button" class="ghost" data-action="novice-ask">我不知道怎么问</button><button type="button" class="ghost" data-action="novice-ai-error">AI 的回答可能错了</button><button type="button" class="ghost" data-action="novice-reset">回到第一步</button></div><p class="small">独立挑战：${esc(review.independentChallenge)} · 下一关：${esc(review.nextStep)}</p></section>`;
  }

  private playPageTransition(): void {
    const main = this.root.querySelector<HTMLElement>("main.app-shell");
    if (!main) return;
    const transitionId = ++this.pageTransitionId;
    main.dataset.transitionEvent = `${this.nav}:${transitionId}`;
    main.dataset.transitionStatus = this.reducedMotion ? "SKIPPED_REDUCED_MOTION" : "PLAYING";
    if (this.reducedMotion || typeof main.animate !== "function") {
      main.dataset.transitionStatus = "SKIPPED";
      return;
    }
    const animation = main.animate([{ opacity: 0.35, transform: "translateY(8px)" }, { opacity: 1, transform: "translateY(0)" }], { duration: 320, easing: "cubic-bezier(.2,.8,.2,1)", fill: "both" });
    animation.onfinish = () => {
      if (main.dataset.transitionEvent === `${this.nav}:${transitionId}`) main.dataset.transitionStatus = "COMPLETED";
    };
  }

  private render(): void {
    const lesson = this.lesson;
    const status = this.progressSnapshot.states[this.selectedUnitId] ?? "LOCKED";
    this.root.innerHTML = `<style>${styles()}${phase301StyleRules}${phase33StyleRules}${phase34StyleRules}${phase40StyleRules}${phase401StyleRules}${phase5StyleRules}${phase302StyleRules}${phase303StyleRules}${phase304StyleRules}${phase310StyleRules}${phase320StyleRules}${phase322StyleRules}${phase323StyleRules}${WARM_THEME_OVERRIDES}</style><main class="app-shell product-transition" data-app="agent-village-phase304" data-product-version="${PHASE324_RELEASE_VERSION}" data-product-contract="${PHASE324_PRODUCT_VERSION}" data-legacy-product-version="${PHASE322_RELEASE_VERSION}" data-reduced-motion="${this.reducedMotion}" data-character-state="${this.characterState}" data-motion-event="${esc(this.characterEvent)}" data-testid="primary-view">
      <header class="hero adventure-header"><div class="hero-brand"><div class="brand-seal" aria-hidden="true">ANV</div><div><div class="eyebrow">Agent 新手村 ${PHASE324_RELEASE_VERSION} · 桌面学习工作台 · 兼容 3.0.4 / 3.1.0 / 3.2.0 / 3.2.1 / 3.2.2</div><h1>从第一次小操作，到独立构建 Agent</h1><p>保留原有世界与伙伴，让每一关都真正完成“理解 → 动手 → 观察 → 修复 → 迁移”。</p></div></div><div class="hero-state"><span data-testid="app-health">LOCAL_HTTP_READY</span><span data-testid="shell-state">${this.phase}</span><span data-testid="desktop-mode">${this.desktopInfo ? `DESKTOP · ${this.desktopInfo.arch}` : "BROWSER_COMPATIBILITY_MODE"}</span><span data-testid="course-hash">PRODUCT ${PHASE324_RELEASE_VERSION} · COURSE ${PHASE304_CURRICULUM_VERSION}</span><span data-testid="audio-runtime">AUDIO · ${this.audioSettings.muted ? "MUTED" : "OFFLINE_READY"}</span><span class="page-motion-status" data-testid="motion-status">EVENT · ${esc(this.characterEvent)}</span></div><span data-product-version="3.1.0" hidden>3.1.0 compatibility boundary</span><span data-product-version="3.2.0" hidden>3.2.0 compatibility boundary</span><span data-product-version="3.2.1" hidden>3.2.1 compatibility boundary</span><span data-product-version="3.2.2" hidden>3.2.2 compatibility boundary</span></header>
      <nav class="product-nav" data-testid="product-nav">${[["map", "世界地图"], ["task", "今日学习 · 当前任务"], ["dictionary", "词典/知识库"], ["labs", "实践工坊"], ["projects", "我的项目"], ["achievements", "成长档案"], ["settings", "设置"]].map(([id, label]) => `<button type="button" data-nav="${id}" class="${this.nav === id ? "active" : "ghost"}">${label}</button>`).join("")}</nav>
      ${this.renderPrologue()}
      ${renderPhase5Onboarding(this.onboarding)}
      <section class="guide-row" data-testid="guide-panel"></section>
      <section class="map-section primary-view" data-view="map">${this.renderHomeDashboard()}<div class="section-heading world-map-heading"><div><span class="eyebrow">八个学习区域 · ${PHASE32_COURSE_MANIFEST.units.length} 个 Unit · 10 个能力阶段</span><h2>世界地图</h2></div><span class="small">每个世界都有目标、核心实践、作品、Boss 范围和下一世界衔接。</span></div><div class="world-map" data-testid="world-map"></div></section>
      <section class="current-section primary-view" data-view="task"><div class="section-heading"><div><span class="eyebrow">今日学习 · 当前任务</span><h2 data-testid="current-lesson">${esc(lesson?.title ?? "加载中")}</h2></div><span class="status-pill" data-testid="unit-status">${esc(status)}</span></div>${this.activeBossWorldId ? this.renderBossChallenge() : `${renderPhase310Workshop({ task: phase310WorkshopTask(this.workshopTaskId), draft: this.workshopDraft, allSources: WORK_BRIEF_SOURCES, currentRun: this.workshopRun, previousRun: this.workshopPreviousRun, running: this.workshopRunning, message: this.workshopMessage, completedStepIds: this.workshopCompletedStepIds })}${this.renderFeedbackScene()}<div data-testid="lesson-renderer-container"></div><div class="lesson-actions"><button class="ghost" data-action="toggle-technical">技术细节</button><button class="ghost" data-action="show-aha">查看啊哈时刻</button><button class="ghost" data-action="open-related-lab">打开相关实验室</button></div>`}</section>
      <section class="workbench-section primary-view" data-view="task"><div data-testid="exercise-workbench"></div></section>
      <section class="lab-section primary-view" data-view="labs"><div class="section-heading"><div><span class="eyebrow">实践工坊</span><h2>把课程连接到运行时</h2></div><span class="small">文件工作区、Agent、Workflow、检索、Skill、MCP、Memory、Harness、Evals 都在同一条学习记录里。</span></div><nav class="lab-nav" data-testid="lab-nav">${(["workbench", "course", "api", "python", "agent", "retrieval", "workflow", "skill", "mcp", "context", "memory", "harness", "evals"] as LabId[]).map(id => `<button type="button" class="${id === this.lab ? "active" : "ghost"}" data-lab="${id}">${this.labLabel(id)}</button>`).join("")}</nav><div data-testid="lab-panel"></div></section>
      <section class="projects-section primary-view" data-view="projects"><div class="section-heading"><div><span class="eyebrow">我的项目</span><h2>三个可以从草稿开始的作品</h2></div><span class="small">编辑 → 失败 → 修复 → 验证 → 导出 → 重新导入</span></div><div class="project-grid" data-testid="project-list">${this.projects()}</div><pre data-testid="project-output">${esc(this.projectOutput || "选择一个作品开始编辑")}</pre></section>
      <section class="knowledge-section primary-view" data-view="dictionary"><div class="section-heading"><div><span class="eyebrow">长期能力 + 2026 参考</span><h2>词典 / 知识库</h2></div><span class="small">概念会长期存在，工具版本会变化；本地产品不依赖在线文档。</span></div><p>先掌握文件、程序、错误、JSON、Prompt、工具、流程和评估这些不容易过时的边界，再把它们迁移到当年的工具。</p><div class="knowledge-toolbar"><label>搜索概念<input data-field="knowledge-search" value="${esc(this.knowledgeQuery)}" placeholder="搜索 JSON、Agent、Trace、Python…"></label><span class="small">已收藏 ${this.favoriteReferenceIds.size} 项 · 回车或离开输入框筛选</span></div><p class="content-version" data-testid="content-version">CURRICULUM_VERSION=${PHASE304_CURRICULUM_VERSION} · CONTENT_VERSION=${PHASE5_CONTENT_METADATA.CONTENT_VERSION} · LAST_REVIEWED_AT=${PHASE5_CONTENT_METADATA.LAST_REVIEWED_AT} · COMPATIBILITY_STATUS=${PHASE5_CONTENT_METADATA.COMPATIBILITY_STATUS}</p><div class="tech-reference-grid" data-testid="tech-reference-grid">${this.renderTechReferences()}</div>${this.renderAiCompetencyGrid()}<details><summary>3.0.4 权威课程状态</summary><pre>${json(PHASE32_STATUS_MATRIX)}</pre></details></section>
      <section class="progress-section primary-view" data-testid="progress-panel" data-view="achievements"><div class="section-heading"><div><span class="eyebrow">成长档案 · ${esc(this.profileDisplayName)}</span><h2>完成 ≠ 掌握</h2></div><span class="xp-badge" data-testid="xp-value">XP ${this.progressSnapshot.xp}</span></div><p data-testid="artifact-status">${this.learningRecordCounts.evidence ? "SAVED · 运行证据已保存" : "EMPTY · 尚无完成作品"}</p><p data-testid="course-progress">${this.completedUnitCount()}/36 主线 Unit 已完成或掌握 · 选修 ${this.completedOptionalUnitCount()}/3 · Boss ${Object.values(this.completedBosses).filter(Boolean).length}/8</p><p data-testid="achievement-list">${this.progressSnapshot.achievements.length ? this.progressSnapshot.achievements.join(" · ") : "暂无成就"}</p><p data-testid="learning-record-counts">学习记录：${this.learningRecordCounts.attempts} 次尝试 · ${this.learningRecordCounts.evidence} 条证据 · ${this.learningRecordCounts.artifacts} 个产物</p><p data-testid="graduation-status">${this.progressSnapshot.achievements.includes("graduation:phase32") ? "GRADUATED · Phase 3.2 毕业路径完成" : "GRADUATION_PATH · 需要 36 个主线 Unit 和完整项目证据后才能毕业"}</p><button type="button" data-action="validate-graduation">验证毕业证据</button><p data-testid="graduation-validation" class="status-line">${esc(this.graduationMessage || "尚未运行毕业验证")}</p>${this.renderLearningReview()}${this.renderArtifactManager()}${renderPhase310GrowthProfile({ completedUnits: this.completedUnitCount(), totalUnits: REQUIRED_UNIT_IDS.length, evidence: this.learningRecordCounts.evidence, artifacts: this.learningRecordCounts.artifacts, projects: (["work-brief", "python-cleaning", "local-agent"] as ProjectId[]).map(id => ({ title: id === "work-brief" ? "智能工作资料整理助手" : id === "python-cleaning" ? "数据处理助手" : "个人 Agent", status: this.projectRuns[id]?.result.status === "COMPLETED" ? "已运行 · 等待独立验收" : "未完成 · 继续实践" })), nextAction: this.workshopRun?.result.status === "COMPLETED" ? "修改今日任务的一项要求，比较两次运行后再进入 Agent Builder。" : "完成今日任务：选择三份资料，运行并查看来源映射。" })}${this.renderCharacterActionShowcase()}</section>
      <section class="settings-section primary-view" data-view="settings"><h2>设置</h2><p>核心课程、运行时和声音反馈都在本地工作；真实模型连接仍是可选能力，不会阻塞初学者。</p>${this.settings()}</section>
    </main>`;
    const labHeading = this.root.querySelector<HTMLElement>('[data-view="labs"] .section-heading');
    if (labHeading) {
      const backToUnit = document.createElement("button");
      backToUnit.type = "button";
      backToUnit.className = "ghost";
      backToUnit.dataset.action = "back-to-unit";
      backToUnit.textContent = "返回当前 Unit";
      labHeading.append(backToUnit);
    }
    renderPhase32WorldMap(this.root.querySelector<HTMLElement>('[data-testid="world-map"]')!, this.lessons, { ...this.progressSnapshot, bosses: this.completedBosses }, this.selectedLessonId, id => this.selectLesson(id), id => { void this.openBossChallenge(id); }, { reducedMotion: this.reducedMotion });
    const guidePhase = this.exercise?.state.status === "FAILED" ? "ERROR" : this.exercise?.state.status === "COMPLETED" ? "SUCCESS" : this.phase === "ERROR" ? "ERROR" : this.phase === "RUNNING" ? "LOADING" : "READY";
    renderCharacterGuide(this.root.querySelector<HTMLElement>('[data-testid="guide-panel"]')!, { phase: guidePhase, characterState: this.characterState, event: this.characterEvent, message: this.exercise?.state.status === "FAILED" ? "失败证据已经留下，先定位原因再修复。" : "培培负责目标，小黑负责证据；每次成长都来自一次可观察验证。" }, this.reducedMotion);
    const lessonContainer = this.root.querySelector<HTMLElement>('[data-testid="lesson-renderer-container"]');
    if (lessonContainer && !this.activeBossWorldId) renderLesson(lessonContainer, lesson, {
      failureCount: this.exercise?.evidence.filter(item => !item.valid).length ?? 0,
      showTechnicalDetails: this.showTechnicalDetails,
      showAha: this.exercise?.state.status === "COMPLETED" || this.progressSnapshot.states[this.selectedUnitId] === "MASTERED",
      hintLevel: this.lessonHintLevel,
      teachingMode: this.teachingMode,
      exerciseStatus: this.exercise?.state.status,
    });
    const exerciseContainer = this.root.querySelector<HTMLElement>('[data-testid="exercise-workbench"]');
    if (exerciseContainer && !this.activeBossWorldId) this.renderExercise(exerciseContainer);
    const bossRenderer = this.root.querySelector<HTMLElement>('[data-testid="boss-exercise-renderer"]');
    if (bossRenderer && this.activeBossWorldId && this.bossInstance) {
      const definition = PHASE32_EXERCISE_REGISTRY[this.bossInstance.exerciseUnitId];
      renderExerciseRenderer(bossRenderer, definition, this.bossFormInput, PHASE51_BOSS_FORM_TYPE[this.activeBossWorldId]);
    }
    this.renderLab(this.root.querySelector<HTMLElement>('[data-testid="lab-panel"]')!);
    this.bindEvents();
    this.applyNavigation();
    this.playPageTransition();
  }

  private bindEvents(): void {
    this.root.querySelectorAll<HTMLElement>("[data-nav], [data-lab], [data-action], [data-map-action]").forEach(element => element.addEventListener("click", () => this.playSound("ui")));
    this.root.querySelectorAll<HTMLButtonElement>("[data-nav]").forEach(button => button.addEventListener("click", () => { const next = button.dataset.nav; if (this.isNav(next)) this.navigate(next); }));
    this.root.querySelector<HTMLButtonElement>('[data-action="onboarding-next"]')?.addEventListener("click", () => void this.advanceOnboarding());
    this.root.querySelector<HTMLButtonElement>('[data-action="onboarding-goal"]')?.addEventListener("click", () => void this.saveOnboardingGoal());
    this.root.querySelector<HTMLButtonElement>('[data-action="onboarding-open-task"]')?.addEventListener("click", () => void this.openOnboardingTask());
    this.root.querySelector<HTMLButtonElement>('[data-action="onboarding-open-exercise"]')?.addEventListener("click", () => void this.advanceOnboarding("EXERCISE_OPENED"));
    this.root.querySelector<HTMLButtonElement>('[data-action="prologue-prev"]')?.addEventListener("click", () => void this.advancePrologue(-1));
    this.root.querySelector<HTMLButtonElement>('[data-action="prologue-next"]')?.addEventListener("click", () => void this.advancePrologue(1));
    this.root.querySelectorAll<HTMLButtonElement>('[data-action="first-stage-open"]').forEach(button => button.addEventListener("click", () => this.openFirstStageRoute(button.dataset.route ?? "task")));
    this.root.querySelector<HTMLButtonElement>('[data-action="submit-boss"]')?.addEventListener("click", () => void this.submitBossChallenge());
    this.root.querySelector<HTMLButtonElement>('[data-action="close-boss"]')?.addEventListener("click", () => { this.activeBossWorldId = undefined; this.bossInstance = undefined; this.bossFormInput = {}; this.bossMessage = ""; this.render(); });
    this.root.querySelectorAll<HTMLButtonElement>("[data-lab]").forEach(button => button.addEventListener("click", () => { this.lab = (button.dataset.lab ?? "course") as LabId; this.navigate("labs"); this.renderLab(this.root.querySelector<HTMLElement>('[data-testid="lab-panel"]')!); this.applyLabNavigation(); }));
    this.root.querySelector<HTMLButtonElement>('[data-action="continue-learning"]')?.addEventListener("click", () => this.navigate("task"));
    this.root.querySelector<HTMLButtonElement>('[data-action="start-daily-task"]')?.addEventListener("click", () => { this.navigate("task"); this.root.querySelector<HTMLElement>('[data-testid="daily-workshop"]')?.scrollIntoView({ behavior: "smooth", block: "start" }); });
    this.root.querySelectorAll<HTMLButtonElement>('[data-action="select-workshop-task"]').forEach(button => button.addEventListener("click", () => this.selectWorkshopTask(button.dataset.workshopTaskId ?? "meeting-brief")));
    this.root.querySelector<HTMLButtonElement>('[data-action="run-workshop"]')?.addEventListener("click", () => void this.runWorkshopTask());
    this.root.querySelector<HTMLButtonElement>('[data-action="export-workshop-config"]')?.addEventListener("click", () => this.exportWorkshopConfig());
    this.root.querySelector<HTMLButtonElement>('[data-action="open-daily-agent"]')?.addEventListener("click", () => { this.lab = "agent"; this.navigate("labs"); this.render(); });
    this.root.querySelectorAll<HTMLButtonElement>('[data-action="download-workshop-file"]').forEach(button => button.addEventListener("click", () => {
      const file = button.dataset.workshopFile ?? "";
      const content = this.workshopRun?.result.files[file];
      if (content !== undefined) this.downloadText(file, content, "text/plain");
    }));
    this.root.querySelector<HTMLButtonElement>('[data-action="open-route"]')?.addEventListener("click", () => {
      this.root.querySelector<HTMLElement>('[data-testid="world-map"]')?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    this.root.querySelector<HTMLButtonElement>('[data-action="toggle-technical"]')?.addEventListener("click", () => { this.showTechnicalDetails = !this.showTechnicalDetails; this.render(); });
    this.root.querySelector<HTMLButtonElement>('[data-action="show-aha"]')?.addEventListener("click", () => { this.showTechnicalDetails = true; this.root.querySelector<HTMLElement>('[data-testid="lesson-aha"]')?.removeAttribute("hidden"); });
    this.root.querySelectorAll<HTMLButtonElement>('[data-action="lesson-mode"]').forEach(button => button.addEventListener("click", () => {
      const mode = button.dataset.teachingMode;
      if (mode === "GUIDED" || mode === "ASSISTED" || mode === "BREAKDOWN" || mode === "PRINCIPLE" || mode === "INDEPENDENT") {
        if (mode === "INDEPENDENT" && !["COMPLETED", "MASTERED"].includes(this.exercise?.state.status ?? "") && !["COMPLETED", "MASTERED"].includes(this.progressSnapshot.states[this.selectedUnitId] ?? "")) {
          this.modeMessage = "INDEPENDENT_LOCKED · 先完成一次真实练习，观察运行结果后再换新输入挑战。";
          this.render();
          return;
        }
        this.teachingMode = mode === "BREAKDOWN" || mode === "PRINCIPLE" ? "ASSISTED" : mode;
        if (mode === "INDEPENDENT" && ["COMPLETED", "MASTERED"].includes(this.progressSnapshot.states[this.selectedUnitId] ?? "")) {
          // Start a clean validator session for the transfer attempt, while
          // keeping lastExerciseInput as the private training baseline. The
          // learner must enter a new context and a new candidate input.
          this.exercise = this.engine.start(PHASE32_EXERCISE_REGISTRY[this.selectedUnitId].exerciseId);
          this.exerciseFormInput = {};
          this.exerciseJson = "";
        }
        if (mode === "ASSISTED") this.lessonHintLevel = Math.max(this.lessonHintLevel, 1);
        if (mode === "BREAKDOWN") this.lessonHintLevel = Math.max(this.lessonHintLevel, 2);
        if (mode === "PRINCIPLE") this.showTechnicalDetails = true;
        this.modeMessage = mode === "INDEPENDENT" ? "INDEPENDENT_READY · 请写新的输入场景；系统不会展示训练答案。" : "";
        this.render();
      }
    }));
    this.root.querySelector<HTMLButtonElement>('[data-action="lesson-hint"]')?.addEventListener("click", () => { this.lessonHintLevel = Math.min(3, this.lessonHintLevel + 1); this.teachingMode = "ASSISTED"; this.setCharacterState("HINT", "LESSON_HINT"); this.render(); });
    this.root.querySelector<HTMLButtonElement>('[data-action="lesson-breakdown"]')?.addEventListener("click", () => { this.lessonHintLevel = Math.max(2, this.lessonHintLevel); this.teachingMode = "ASSISTED"; this.render(); });
    this.root.querySelector<HTMLButtonElement>('[data-action="lesson-principle"]')?.addEventListener("click", () => { this.showTechnicalDetails = true; this.render(); });
    this.root.querySelector<HTMLButtonElement>('[data-action="lesson-retry"]')?.addEventListener("click", () => { this.exercise = this.engine.retry(); this.teachingMode = "ASSISTED"; this.render(); });
    this.root.querySelector<HTMLButtonElement>('[data-action="novice-stuck"]')?.addEventListener("click", () => { this.noviceSupportMode = "STUCK"; this.noviceSupportLevel = Math.min(3, this.noviceSupportLevel + 1); this.setCharacterState("HINT", "NOVICE_STUCK_RESCUE"); this.render(); });
    this.root.querySelector<HTMLButtonElement>('[data-action="novice-ask"]')?.addEventListener("click", () => { this.noviceSupportMode = "ASK"; this.noviceSupportLevel = Math.max(1, this.noviceSupportLevel); this.setCharacterState("EXPLAIN", "NOVICE_QUESTION_TEMPLATE"); this.render(); });
    this.root.querySelector<HTMLButtonElement>('[data-action="novice-ai-error"]')?.addEventListener("click", () => { this.noviceSupportMode = "AI_ERROR"; this.noviceSupportLevel = Math.max(1, this.noviceSupportLevel); this.setCharacterState("THINK", "NOVICE_AI_ERROR_REVIEW"); this.render(); });
    this.root.querySelector<HTMLButtonElement>('[data-action="novice-reset"]')?.addEventListener("click", () => { this.noviceSupportMode = "NEXT"; this.noviceSupportLevel = 0; this.setCharacterState("TALK", "NOVICE_FIRST_STEP"); this.render(); });
    this.root.querySelector<HTMLButtonElement>('[data-action="open-related-lab"]')?.addEventListener("click", () => { this.lab = this.relatedLabForUnit(this.selectedUnitId); this.navigate("labs"); this.renderLab(this.root.querySelector<HTMLElement>('[data-testid="lab-panel"]')!); this.applyLabNavigation(); });
    this.root.querySelector<HTMLInputElement>('[data-field="knowledge-search"]')?.addEventListener("change", event => { this.knowledgeQuery = (event.target as HTMLInputElement).value; this.render(); });
    this.root.querySelectorAll<HTMLButtonElement>('[data-action="toggle-favorite-reference"]').forEach(button => button.addEventListener("click", () => void this.toggleFavoriteReference(button.dataset.referenceId ?? "")));
    this.root.querySelectorAll<HTMLButtonElement>('[data-action="review-wrong-answer"]').forEach(button => button.addEventListener("click", () => this.reviewWrongAnswer(button.dataset.unitId ?? "")));
    this.root.querySelector<HTMLButtonElement>('[data-action="back-to-unit"]')?.addEventListener("click", () => this.navigate("task"));
    this.root.querySelector<HTMLButtonElement>('[data-action="validate-graduation"]')?.addEventListener("click", () => void this.validateGraduation());
    this.root.querySelectorAll<HTMLButtonElement>('[data-action="run-project"]').forEach(button => button.addEventListener("click", () => void this.runProject(button.dataset.projectId as ProjectId)));
    this.root.querySelectorAll<HTMLButtonElement>('[data-action="independent-project"]').forEach(button => button.addEventListener("click", () => void this.runIndependentProject(button.dataset.projectId as ProjectId)));
    this.root.querySelectorAll<HTMLButtonElement>('[data-action="export-project"]').forEach(button => button.addEventListener("click", () => void this.exportProject(button.dataset.projectId as ProjectId)));
    this.root.querySelectorAll<HTMLInputElement>('[data-action="import-project-file"]').forEach(input => input.addEventListener("change", () => void this.importProject(input.dataset.projectId as ProjectId, input.files?.[0])));
    this.root.querySelectorAll<HTMLButtonElement>('[data-action="download-project-file"]').forEach(button => button.addEventListener("click", () => {
      const projectId = button.dataset.projectId as ProjectId;
      const card = button.closest<HTMLElement>("[data-project-id]");
      const file = card?.querySelector<HTMLSelectElement>(`[data-project-file="${projectId}"]`)?.value;
      const content = file ? this.projectRuns[projectId]?.result.files[file] : undefined;
      if (file && content !== undefined) this.downloadText(file, content, "text/plain");
    }));
    this.root.querySelectorAll<HTMLElement>("[data-project-field], [data-project-challenge-field]").forEach(field => field.addEventListener("input", () => {
      const projectId = field.closest<HTMLElement>("[data-project-id]")?.dataset.projectId as ProjectId | undefined;
      if (projectId) void this.persistProjectDraft(projectId);
    }));
    this.root.querySelector<HTMLButtonElement>('[data-action="export-backup"]')?.addEventListener("click", () => void this.exportProductBackup());
    this.root.querySelector<HTMLInputElement>('[data-action="import-backup-file"]')?.addEventListener("change", event => void this.readBackupFile((event.target as HTMLInputElement).files?.[0]));
    this.root.querySelector<HTMLButtonElement>('[data-action="verify-backup"]')?.addEventListener("click", () => void this.verifyProductBackup());
    this.root.querySelector<HTMLButtonElement>('[data-action="restore-backup"]')?.addEventListener("click", () => void this.importProductBackup());
    this.root.querySelector<HTMLButtonElement>('[data-action="desktop-choose-project"]')?.addEventListener("click", () => void this.chooseProjectDirectory());
    this.root.querySelector<HTMLButtonElement>('[data-action="desktop-open-project"]')?.addEventListener("click", () => void this.openSelectedProjectDirectory());
    this.root.querySelector<HTMLButtonElement>('[data-action="desktop-open-backups"]')?.addEventListener("click", () => void this.openDesktopBackupDirectory());
    this.root.querySelector<HTMLInputElement>('[data-action="toggle-reduced-motion"]')?.addEventListener("change", event => void this.setReducedMotion((event.target as HTMLInputElement).checked));
    this.root.querySelectorAll<HTMLInputElement>('[data-audio-setting]').forEach(input => input.addEventListener("change", event => {
      const target = event.target as HTMLInputElement;
      void this.setAudioSetting(target.dataset.audioSetting ?? "", target.type === "checkbox" ? target.checked : target.value);
    }));
    this.root.querySelectorAll<HTMLButtonElement>('[data-action="preview-audio"]').forEach(button => button.addEventListener("click", () => {
      const sound = button.dataset.audioType as Phase320SoundId;
      const receipt = this.audioManager.preview(sound);
      this.audioMessage = `试听 ${sound} · ${receipt.status} · ${receipt.at}`;
      this.setCharacterState(sound === "failure" ? "FAILURE" : sound === "success" ? "CELEBRATE" : "TALK", `PREVIEW_${sound.toUpperCase()}`);
      this.render();
    }));
    this.root.querySelector<HTMLTextAreaElement>('[data-field="backup-text"]')?.addEventListener("input", event => { this.backupRaw = (event.target as HTMLTextAreaElement).value; });
    this.applyLabNavigation();
  }

  private async persistOnboarding(): Promise<void> {
    const save = await this.save.get();
    save.settings.phase5Onboarding = this.onboarding as unknown as LabValue;
    await this.persistCanonicalSave(save);
  }

  private async advanceOnboarding(action?: "START" | "PATH_SEEN" | "EXERCISE_OPENED" | "SAVE_COMMITTED"): Promise<void> {
    const chosen = action ?? (this.onboarding.step === "FIRST_LAUNCH_GUIDE" ? "START" : this.onboarding.step === "LEARNING_PATH_INTRODUCTION" ? "PATH_SEEN" : this.onboarding.step === "FIRST_REWARD" || this.onboarding.step === "FIRST_SAVE" ? "SAVE_COMMITTED" : "START");
    this.onboarding = onboardingNext(this.onboarding, chosen);
    await this.persistOnboarding();
    this.render();
  }

  private async saveOnboardingGoal(): Promise<void> {
    const goal = this.root.querySelector<HTMLSelectElement>('[data-field="onboarding-goal"]')?.value || "work-brief";
    this.onboarding = onboardingNext(this.onboarding, "GOAL_SAVED", { learnerGoal: goal });
    await this.persistOnboarding();
    this.render();
  }

  private async openOnboardingTask(): Promise<void> {
    this.onboarding = onboardingNext(this.onboarding, "LESSON_OPENED");
    await this.persistOnboarding();
    this.navigate("task");
    this.render();
  }

  private async openBossChallenge(worldId: string): Promise<void> {
    const spec = phase5BossChallenge(worldId);
    if (!spec) return;
    this.setCharacterState("WALK", "MAP_BOSS_ENTRANCE");
    this.activeBossWorldId = spec.worldId;
    this.bossInstance = undefined;
    this.bossFormInput = spec.worldId === "workflow-factory" ? { workflowPath: "branch" } : {};
    this.bossMessage = "";
    this.navigate("task");
    this.render();
    try {
      this.bossInstance = await createPhase51BossChallengeInstance(spec.worldId);
      this.bossMessage = "挑战资料已发布：请在操作区完成任务。运行结果由本地 Runtime 生成。";
    } catch (error) {
      this.bossMessage = `BOSS_INSTANCE_ERROR · ${error instanceof Error ? error.message : String(error)}`;
    }
    this.render();
  }

  private renderBossChallenge(): string {
    const worldId = this.activeBossWorldId;
    if (!worldId) return "";
    const spec = phase5BossChallenge(worldId);
    if (!spec) return "";
    const instance = this.bossInstance;
    const ready = (instance?.requiredUnitIds ?? spec.prerequisiteUnitIds).every(unitId => ["COMPLETED", "MASTERED"].includes(this.progressSnapshot.states[unitId] ?? "LOCKED"));
    const defeated = this.completedBosses[worldId] === true;
    const missing = (instance?.requiredUnitIds ?? spec.prerequisiteUnitIds).filter(unitId => !["COMPLETED", "MASTERED"].includes(this.progressSnapshot.states[unitId] ?? "LOCKED"));
    const fixture = instance?.fixture;
    return `<section class="boss-challenge" data-testid="boss-challenge" data-boss-world="${esc(worldId)}"><div class="section-heading"><div><span class="eyebrow">终点挑战 · 独立能力验证</span><h2>${esc(spec.title)}</h2><p>${esc(spec.objective)}</p></div><button type="button" class="ghost" data-action="close-boss">返回学习任务</button></div><div class="boss-challenge__status"><span class="status-pill">${defeated ? "已通关" : ready ? "可挑战" : "未解锁"}</span><span>${ready ? "前置学习已满足；提交的是操作，系统会生成独立证据。" : `还需完成 ${missing.length} 个前置单元。`}</span></div><p class="boss-challenge__ability">能力边界：${esc(spec.ability)}</p>${fixture ? `<section class="boss-fixture" data-testid="boss-fixture"><h3>系统发布的挑战资料</h3><strong>${esc(fixture.title)}</strong><p>${esc(fixture.scenario)}</p><ul>${fixture.materials.map(item => `<li>${esc(item)}</li>`).join("")}</ul><small>资料由系统锁定；不能通过修改挑战 ID、输出或 Trace 来证明完成。</small></section>` : `<p class="status-line">正在发布挑战资料…</p>`}<section class="boss-task-contract"><h3>本关要完成</h3><ul>${(instance?.taskRequirements ?? spec.acceptanceCriteria).map(item => `<li>${esc(item)}</li>`).join("")}</ul></section>${instance ? `<div data-testid="boss-exercise-renderer"></div><details class="advanced-input"><summary>高级结构化输入（可选）</summary><p class="small">高级输入仍不能声明 runId、状态、输出、Trace、Hash 或成功布尔值；系统会拒绝这些证明字段。</p></details>` : ""}<div class="actions"><button type="button" data-action="submit-boss" ${ready && !defeated && instance ? "" : "disabled"}>运行并验证挑战</button></div><p data-testid="boss-status" class="status-line">${esc(this.bossMessage || (defeated ? "已通关 · 独立运行证据和作品已保存" : instance ? "等待你的实际操作" : "等待系统发布挑战资料"))}</p></section>`;
  }

  private async submitBossChallenge(): Promise<void> {
    const worldId = this.activeBossWorldId;
    const instance = this.bossInstance;
    if (!worldId || !instance) return;
    // This is a service-side gate, independent of the button's disabled state.
    this.progressSnapshot = await this.progress.snapshot();
    if (!instance.requiredUnitIds.every(unitId => ["COMPLETED", "MASTERED"].includes(this.progressSnapshot.states[unitId] ?? "LOCKED"))) {
      this.bossMessage = "BOSS_LOCKED · 前置学习状态已变化，请先完成前置任务";
      this.render();
      return;
    }
    const renderer = this.root.querySelector<HTMLElement>('[data-testid="boss-exercise-renderer"]');
    const type = PHASE51_BOSS_FORM_TYPE[worldId];
    const input = renderer ? collectExerciseInput(renderer, type) : {};
    this.bossFormInput = structuredClone(input);
    this.playSound("run", "THINK", "BOSS_RUN");
    this.phase = "RUNNING";
    this.bossMessage = "运行中 · 正在生成执行状态、Trace 和 Receipt…";
    this.render();
    if (type === "PYTHON_EXECUTION") {
      this.pythonRuntime ??= new PythonRuntime({ mode: "PYODIDE", workerFactory: createBrowserPyodideWorker, defaultTimeoutMs: 30_000 });
    }
    const result = await runPhase51BossChallenge(instance, input, { attemptId: `phase51-boss:${worldId}:${Date.now()}`, ...(this.pythonRuntime ? { pythonRuntime: this.pythonRuntime } : {}) });
    const primaryRunId = result.runId;
    if (!result.valid || !result.artifact || !result.artifactHash) {
      this.playSound("failure", "FAILURE", "BOSS_FAILURE");
      const failedChecks = result.checks.filter(check => !check.passed).map(check => `${check.id}:${check.detail}`).slice(0, 3).join(" · ");
      this.bossMessage = `BOSS_FAILED · ${result.errorCode ?? "BOSS_VALIDATION_FAILED"} · ${failedChecks || "请按失败检查逐项修复"}`;
      const save = await this.save.get();
      save.attempts.push({ attemptId: primaryRunId, unitId: `boss:${worldId}`, runId: primaryRunId, kind: "boss-failure", state: result.errorCode ?? "FAILED", receiptIds: result.receipts.map(receipt => receipt.receiptId) });
      save.evidence.push({ unitId: `boss:${worldId}`, runId: primaryRunId, kind: "boss", valid: false, independent: true, challengeId: instance.challengeId, fixtureId: instance.fixtureId, fixtureHash: instance.fixtureHash, runtimeStatus: result.runtimeStatus, checks: result.checks.map(check => ({ id: check.id, passed: check.passed, detail: check.detail })) });
      await this.persistCanonicalSave(save);
      this.phase = "READY";
      this.render();
      return;
    }
    // Re-check immediately before the completion write as well. A Boss cannot
    // be cleared because the UI used to be enabled earlier in the session.
    this.progressSnapshot = await this.progress.snapshot();
    if (!instance.requiredUnitIds.every(unitId => ["COMPLETED", "MASTERED"].includes(this.progressSnapshot.states[unitId] ?? "LOCKED"))) {
      this.bossMessage = "BOSS_LOCKED · 运行完成但前置状态已变化，未写入通关奖励";
      this.phase = "READY";
      this.render();
      return;
    }
    await this.artifacts.collect(primaryRunId, { name: result.artifact.type, value: result.artifact.content });
    const save = await this.save.get();
    save.attempts.push({ attemptId: primaryRunId, unitId: `boss:${worldId}`, runId: primaryRunId, kind: "boss-completion", state: "COMPLETED", receiptIds: result.receipts.map(receipt => receipt.receiptId) });
    save.evidence.push({ unitId: `boss:${worldId}`, runId: primaryRunId, kind: "boss", valid: true, independent: true, challengeId: instance.challengeId, fixtureId: instance.fixtureId, fixtureHash: instance.fixtureHash, candidateHash: result.semanticOutputHash, artifactRunId: primaryRunId, runtimeStatus: result.runtimeStatus, checks: result.checks.map(check => ({ id: check.id, passed: check.passed, detail: check.detail })) });
    save.achievements = [...new Set([...save.achievements, `boss:defeated:${worldId}`])];
    await this.persistCanonicalSave(save);
    this.completedBosses[worldId] = true;
    this.playSound("success", "CELEBRATE", "BOSS_SUCCESS");
    this.bossMessage = `BOSS_DEFEATED · ${result.artifactHash} · 运行证据已写入本地存档`;
    this.phase = "READY";
    this.render();
  }

  private selectLesson(lessonId: string): void {
    const lesson = this.lessons.find(item => item.lessonId === lessonId);
    if (!lesson) return;
    this.setCharacterState("WALK", "MAP_LESSON_SELECTED");
    this.selectedLessonId = lessonId;
    this.selectedUnitId = lesson.unitId;
    this.exercise = this.engine.start(PHASE32_EXERCISE_REGISTRY[lesson.unitId].exerciseId);
    this.exerciseJson = "";
    this.exerciseFormInput = {};
    this.lastExerciseInput = {};
    this.masteryJson = "";
    this.masteryMessage = "";
    this.showTechnicalDetails = false;
    this.lessonHintLevel = 0;
    this.teachingMode = "GUIDED";
    this.modeMessage = "";
    this.noviceSupportMode = "NEXT";
    this.noviceSupportLevel = 0;
    this.navigate("task");
    this.render();
  }

  private selectNextLesson(): void {
    const currentIndex = this.lessons.findIndex(item => item.lessonId === this.selectedLessonId);
    const candidates = this.lessons.slice(Math.max(currentIndex + 1, 0)).filter(item => (this.progressSnapshot.states[item.unitId] ?? "LOCKED") !== "LOCKED");
    const next = candidates.find(item => REQUIRED_UNIT_IDS.includes(item.unitId)) ?? candidates[0];
    if (next) this.selectLesson(next.lessonId);
    else {
      this.labOutput = "ROUTE_COMPLETE · 当前已没有新的开放 Unit；可以回到地图挑战其他世界。";
      this.navigate("map");
      this.render();
    }
  }

  private renderExercise(container: HTMLElement): void {
    const definition = PHASE32_EXERCISE_REGISTRY[this.selectedUnitId];
    const snapshot = this.exercise;
    const status = snapshot.state.status;
    const teaching = getPhase301TeachingFlow(this.selectedUnitId);
    const review = phase321UnitReview(this.selectedUnitId);
    const quality = phase302UnitQuality(this.selectedUnitId);
    const depth = phase303UnitDepth(this.selectedUnitId);
    const schemaHint = this.schemaHint(definition.exerciseType);
    const unitState = this.progressSnapshot.states[this.selectedUnitId] ?? "LOCKED";
    const masteryChallenge = this.masteryChallenges[this.selectedUnitId];
    const masterySpec = masteryChallenge?.getChallenge();
    const masteryPanel = status === "COMPLETED" || unitState === "MASTERED"
      ? `<section class="mastery-panel" data-testid="mastery-panel"><h3>独立迁移挑战 · 完成 ≠ 掌握</h3><p class="small">系统发布：${esc(masterySpec?.fixtureId ?? "unknown")} · ${esc(masteryChallenge?.contextPrompt ?? "")}</p><p class="mastery-brief"><strong>${esc(masterySpec?.fixture.title ?? "新的业务资料")}</strong><br>${esc(masterySpec?.fixture.scenario ?? "请用新的实际输入完成任务。")}<br><span class="small">可观察材料：${esc(masterySpec?.fixture.materials.join("、") ?? "系统 Fixture")}</span></p><p class="small">这里是空白挑战表单。正确答案不会下发到页面；输出、Trace、Artifact 和 Receipt 均由运行时创建。</p><div data-testid="mastery-renderer-container"></div><label>挑战上下文<input data-field="mastery-context" value="${esc("把这套方法迁移到一份新的业务资料")}"></label><details class="advanced-input" open><summary>高级 JSON（可选，兼容旧存档/调试）</summary><textarea data-field="mastery-json" placeholder='可选：{"challengeId":"系统发布的 ID","context":"你选择的新业务场景","input":{...}}'>${esc(this.masteryJson)}</textarea></details><button type="button" data-action="submit-mastery" ${unitState === "MASTERED" ? "disabled" : ""}>验证独立掌握</button><p data-testid="mastery-status" class="status-line">${esc(this.masteryMessage || (unitState === "MASTERED" ? "MASTERED · 已通过独立证据" : "等待独立迁移输入"))}</p></section>`
      : "";
    const failureExplanation = status === "FAILED" ? `<section class="lesson-error-teaching" data-testid="exercise-error-explanation"><span class="eyebrow">错误解释 · ${esc(teaching.errorTeaching.where)}</span><p><strong>为什么：</strong>${esc(teaching.errorTeaching.why)}</p><p><strong>检查：</strong>${esc(teaching.errorTeaching.check)}</p><p><strong>最小修改：</strong>${esc(teaching.errorTeaching.minimalFix)}</p><p class="small"><strong>下一步：</strong>${esc(teaching.errorTeaching.retry)}</p></section>` : "";
    container.innerHTML = `<div class="workbench-layout"><div class="workbench-main"><div class="workbench-heading"><div><span class="eyebrow">学习练习 · ${esc(teaching.stageTitle)}</span><h2>${esc(this.lesson?.title ?? "当前练习")} · 失败 → 证据 → 修复 → 重试</h2></div><span class="status-pill" data-testid="exercise-status">${status}</span></div>${this.renderNoviceSupport(review, status)}<section class="teaching-contract" data-testid="teaching-contract"><div><span class="eyebrow">本关学习目标</span><strong>${esc(quality.goal)}</strong><p><b>${esc(quality.firstTerm.term)}</b>：${esc(quality.firstTerm.plainLanguage)}</p></div><div class="mode-contract" data-testid="mode-contract"><span class="eyebrow">当前模式 · ${this.teachingMode === "GUIDED" ? "完全跟随" : this.teachingMode === "ASSISTED" ? "引导练习" : "独立挑战"}</span><p>${esc(quality.modes.find(item => item.mode === this.teachingMode)?.learnerMustDo ?? "")}</p></div></section><section class="unit-quality-card" data-testid="unit-quality-score"><div class="unit-quality-card__header"><strong>本关教学质量契约</strong><span class="quality-score">${depth.qualityScore}/5</span></div><p class="small">这不是装饰评分：它提示你本关同时练习理解、前置、操作、修复、独立迁移和 Agent 用途。</p><div class="quality-dimension-grid"><span>理解 ${depth.dimensions.understandability}/5</span><span>前置 ${depth.dimensions.prerequisiteCompleteness}/5</span><span>操作 ${depth.dimensions.operationEffectiveness}/5</span><span>修复 ${depth.dimensions.errorRepair}/5</span><span>独立 ${depth.dimensions.independentCompletion}/5</span><span>Agent ${depth.dimensions.agentRelevance}/5</span></div><p class="small">改进重点：${esc(depth.improvement)}</p></section><p data-testid="beginner-action"><strong>今天只做：</strong>${esc(quality.learnerAction)}</p><p>系统会把真实输入连接到文件、控制台、变量、Trace 和作品；完成不由点击或勾选直接授予。</p><p class="small" data-testid="exercise-schema">本关输入契约：${esc(schemaHint)}</p>${this.modeMessage ? `<p class="mode-message" data-testid="mode-message">${esc(this.modeMessage)}</p>` : ""}${failureExplanation}<div data-testid="exercise-renderer-container"></div><details class="advanced-input"><summary>结构化调试输入</summary><textarea data-field="exercise-json" placeholder="引导模式先不要使用这里；优先完成上面的实际操作">${esc(this.exerciseJson)}</textarea></details><div class="actions"><button type="button" data-action="run-phase32-exercise" ${status === "READY" ? "" : "disabled"}>运行并验证</button><button type="button" class="secondary" data-action="retry-phase32-exercise" ${status === "FAILED" ? "" : "disabled"}>修复后重试</button><button type="button" class="ghost" data-action="phase32-hint">显示渐进提示</button>${status === "COMPLETED" ? `<button type="button" class="secondary" data-action="next-unit">继续下一关</button>` : ""}</div><p class="status-line">${status === "COMPLETED" ? "COMPLETED · Unit artifact 已保存" : status === "FAILED" ? "FAILED · 查看失败证据和诊断" : "READY · 等待真实输入"}</p><p data-testid="exercise-hint" class="hint-box"></p>${masteryPanel}</div><aside class="workbench-side"><section class="panel" data-testid="trace-panel"><h3>工具调用与运行记录</h3><pre>${json(snapshot.evidence)}</pre></section><section class="panel"><h3>作品预览</h3><pre data-testid="artifact-preview">${status === "COMPLETED" ? json(snapshot.evidence.at(-1)?.output) : "通过验证后生成。"}</pre></section>${this.renderPracticeEnvironment(snapshot, definition.exerciseType)}</aside></div>`;
    renderExerciseRenderer(container.querySelector<HTMLElement>('[data-testid="exercise-renderer-container"]')!, definition, this.exerciseFormInput, undefined, { teachingMode: this.teachingMode, learnerAction: quality.learnerAction, observableResult: quality.runtimeEvidence.join("、"), allowAdvancedInput: this.teachingMode === "ASSISTED" });
    const masteryRenderer = container.querySelector<HTMLElement>('[data-testid="mastery-renderer-container"]');
    // Never pass the system-issued expected answer to the renderer. The
    // challenge form starts empty; the validator owns the private expected
    // fixture and only receives learner-entered input on submit.
    if (masteryRenderer && masteryChallenge) renderExerciseRenderer(masteryRenderer, definition, {}, undefined, { teachingMode: "INDEPENDENT", learnerAction: quality.independentRule, observableResult: quality.runtimeEvidence.join("、"), allowAdvancedInput: false });
    container.querySelector<HTMLTextAreaElement>('[data-field="exercise-json"]')?.addEventListener("input", event => { this.exerciseJson = (event.target as HTMLTextAreaElement).value; });
    container.querySelector<HTMLTextAreaElement>('[data-field="mastery-json"]')?.addEventListener("input", event => { this.masteryJson = (event.target as HTMLTextAreaElement).value; });
    container.querySelector<HTMLButtonElement>('[data-action="run-phase32-exercise"]')?.addEventListener("click", () => void this.submitExercise());
    container.querySelector<HTMLButtonElement>('[data-action="retry-phase32-exercise"]')?.addEventListener("click", () => { this.exercise = this.engine.retry(); this.teachingMode = "ASSISTED"; this.noviceSupportMode = "NEXT"; this.noviceSupportLevel = 0; this.setCharacterState("THINK", "UNIT_RETRY"); this.render(); });
    container.querySelector<HTMLButtonElement>('[data-action="phase32-hint"]')?.addEventListener("click", () => { const hint = this.engine.hint(); container.querySelector<HTMLElement>('[data-testid="exercise-hint"]')!.textContent = hint.hint ?? "先读失败证据，再做最小修复。"; });
    container.querySelector<HTMLButtonElement>('[data-action="next-unit"]')?.addEventListener("click", () => this.selectNextLesson());
    container.querySelector<HTMLButtonElement>('[data-action="submit-mastery"]')?.addEventListener("click", () => void this.submitMastery());
  }

  private renderPracticeEnvironment(snapshot: ExerciseSnapshot<Phase32ExerciseOutput>, exerciseType: string): string {
    const latest = snapshot.evidence.at(-1)?.output;
    const latestRecord: Record<string, unknown> = isRecord(latest) ? latest : {};
    const stdout = latestRecord.stdout ?? latestRecord.output ?? "等待运行";
    const receipt = isRecord(latestRecord.receipt) ? latestRecord.receipt : undefined;
    const trace = Array.isArray(latestRecord.trace) ? latestRecord.trace : latestRecord.executionReceipt ?? "等待真实运行";
    const files = snapshot.state.status === "COMPLETED" ? ["/workspace/input", "/workspace/output/artifact.json", "/workspace/trace.json"] : ["/workspace/input", "/workspace/output/（运行后生成）"];
    return `<section class="practice-environment" data-testid="practice-environment"><div class="section-heading"><div><span class="eyebrow">统一实训工作台</span><h3>从输入到作品的可观察环境</h3></div><span class="small">${esc(exerciseType)} · 本地确定性运行</span></div><p class="workbench-link" data-testid="workbench-link">课程动作 → Runtime → 控制台 → Trace → Artifact：${snapshot.state.status === "READY" ? "等待运行" : snapshot.state.status}</p><div class="environment-grid"><section data-testid="environment-files"><strong>文件管理</strong><pre>${esc(files.join("\n"))}</pre></section><section data-testid="environment-editor"><strong>代码 / 配置编辑器</strong><pre>${esc(this.lastExerciseInput && Object.keys(this.lastExerciseInput).length ? JSON.stringify(this.lastExerciseInput, null, 2) : "本关使用结构化练习编辑器")}</pre></section><section data-testid="environment-console"><strong>执行控制台</strong><pre>${esc(typeof stdout === "string" ? stdout : JSON.stringify(stdout, null, 2))}</pre></section><section data-testid="environment-variables"><strong>变量与状态</strong><pre>${esc(JSON.stringify({ unitId: this.selectedUnitId, status: snapshot.state.status, attempts: snapshot.state.attempts.length, teachingMode: this.teachingMode }, null, 2))}</pre></section><section data-testid="environment-agent-config"><strong>Agent 配置</strong><pre>${esc(JSON.stringify({ exerciseType, tools: exerciseType.includes("AGENT") || exerciseType.includes("TOOL") ? "由本关 Runtime 授权" : "本关尚未使用 Agent 工具" }, null, 2))}</pre></section><section data-testid="environment-tool-trace"><strong>Tool / Workflow Trace</strong><pre>${esc(JSON.stringify(trace, null, 2))}</pre></section><section data-testid="environment-run-record"><strong>运行记录</strong><pre>${esc(JSON.stringify(receipt ?? { status: "等待 ExecutionReceipt" }, null, 2))}</pre></section><section data-testid="environment-project-output"><strong>项目文件与运行结果</strong><pre>${esc(this.projectOutput || "完成本关后可在“作品”页继续组合项目")}</pre></section></div></section>`;
  }

  private async submitExercise(): Promise<void> {
    const renderer = this.root.querySelector<HTMLElement>('[data-testid="exercise-renderer-container"]');
    const advanced = this.root.querySelector<HTMLTextAreaElement>('[data-field="exercise-json-advanced"]')?.value.trim() ?? "";
    const raw = this.exerciseJson.trim() || advanced;
    let input: Phase32ExerciseInput = renderer ? collectExerciseInput(renderer, PHASE32_EXERCISE_REGISTRY[this.selectedUnitId].exerciseType) : {};
    if (raw) {
      try { input = JSON.parse(raw) as Phase32ExerciseInput; } catch { input = {}; }
    }
    if (this.teachingMode === "INDEPENDENT") {
      const independentInput = this.root.querySelector<HTMLInputElement>('[data-exercise-field="independentInput"]')?.checked === true;
      const independentContext = this.root.querySelector<HTMLTextAreaElement>('[data-exercise-field="independentContext"]')?.value.trim() ?? "";
      input = { ...input, independentInput, independentContext };
      if (!independentInput || independentContext.length < 8) {
        this.modeMessage = "INDEPENDENT_INPUT_REQUIRED · 勾选新输入确认，并说明这次换了什么资料或目标。";
        this.exerciseFormInput = structuredClone(input);
        this.render();
        return;
      }
      const candidateForComparison = { ...input };
      delete candidateForComparison.independentInput;
      delete candidateForComparison.independentContext;
      const trainingForComparison = { ...this.lastExerciseInput };
      delete trainingForComparison.independentInput;
      delete trainingForComparison.independentContext;
      if (Object.keys(trainingForComparison).length > 0 && await sha256Json(candidateForComparison) === await sha256Json(trainingForComparison)) {
        this.modeMessage = "INDEPENDENT_INPUT_REUSED · 请换一份资料、目标或参数，再重新运行。";
        this.exerciseFormInput = structuredClone(input);
        this.render();
        return;
      }
    }
    this.exerciseFormInput = structuredClone(input);
    this.lastExerciseInput = structuredClone(input);
    this.playSound("run", "THINK", "UNIT_RUN");
    this.phase = "RUNNING";
    const exerciseType = PHASE32_EXERCISE_REGISTRY[this.selectedUnitId].exerciseType;
    if (["CODE_EDITOR", "PYTHON_EXECUTION", "DEBUG_LAB"].includes(exerciseType)) {
      this.pythonRuntime ??= new PythonRuntime({ mode: "PYODIDE", workerFactory: createBrowserPyodideWorker, defaultTimeoutMs: 30_000 });
    }
    this.exercise = await this.engine.submit(input, {
      attemptId: `${this.selectedUnitId}:${Date.now()}`,
      learningMode: this.teachingMode,
      ...(typeof input.independentContext === "string" ? { independentContext: input.independentContext } : {}),
      ...(this.pythonRuntime ? { pythonRuntime: this.pythonRuntime } : {}),
    });
    if (this.exercise.state.status === "FAILED") {
      this.playSound("failure", "FAILURE", "UNIT_FAILURE");
      this.lessonHintLevel = Math.max(1, this.lessonHintLevel);
      this.teachingMode = "ASSISTED";
      this.noviceSupportMode = "STUCK";
      this.noviceSupportLevel = Math.max(2, this.noviceSupportLevel);
    } else {
      this.playSound("success", "SUCCESS", "UNIT_SUCCESS");
      this.noviceSupportMode = "SUCCESS";
      this.noviceSupportLevel = Math.max(1, this.noviceSupportLevel);
    }
    const last = this.exercise.evidence.at(-1);
    const runId = last?.output?.receipt.runId ?? `${this.selectedUnitId}-${this.exercise.state.attempts.length}`;
    if (last?.valid) {
      // Artifact persistence is the first commit boundary. A unit cannot be
      // unlocked when its runtime evidence was not durably stored.
      await this.artifacts.collect(runId, { name: `phase32-artifact-${this.selectedUnitId}`, value: { input, output: (last.output ?? {}) as LabValue, validatorId: PHASE32_EXERCISE_REGISTRY[this.selectedUnitId].validatorSpec.validatorId } as unknown as LabValue });
      // A completed Unit may be re-run for practice. The event id therefore
      // includes the runtime runId; the projection remains idempotent for the
      // Unit state while preserving every new artifact and receipt.
      await this.progress.recordEvent({ id: `phase32-completion:${this.selectedUnitId}:${runId}`, unitId: this.selectedUnitId, kind: "completion", evidence: { valid: true, runId, taskId: `phase32-${this.selectedUnitId}`, independent: this.teachingMode === "INDEPENDENT", ...(this.teachingMode === "INDEPENDENT" ? { independentContext: input.independentContext, independentInput: true } : {}), artifactRunId: runId } });
    } else {
      await this.progress.recordEvent({ id: `phase32-failure:${this.selectedUnitId}:${this.exercise.state.attempts.length}`, unitId: this.selectedUnitId, kind: "failure", evidence: { valid: false, runId, taskId: `phase32-${this.selectedUnitId}`, independent: this.teachingMode === "INDEPENDENT" } });
    }
    this.progressSnapshot = await this.progress.snapshot();
    await this.persistProductSave(runId, last?.valid ? "completion" : "failure");
    if (last?.valid && this.onboarding.step === "FIRST_EXECUTION") {
      this.onboarding = onboardingNext(this.onboarding, "REWARD_EARNED", { firstRunId: runId, rewardId: "first-evidence" });
      await this.persistOnboarding();
    }
    this.phase = "READY";
    this.render();
  }

  private async submitMastery(): Promise<void> {
    this.playSound("run", "THINK", "MASTERY_RUN");
    const unitState = this.progressSnapshot.states[this.selectedUnitId];
    const raw = this.masteryJson.trim();
    let candidate: { challengeId: string; context: string; input: Phase32ExerciseInput } | undefined;
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      if (typeof parsed.challengeId === "string" && typeof parsed.context === "string" && parsed.input && typeof parsed.input === "object" && !Array.isArray(parsed.input)) {
        candidate = { challengeId: parsed.challengeId, context: parsed.context, input: parsed.input as Phase32ExerciseInput };
      }
    } catch { candidate = undefined; }
    if (!candidate && !raw) {
      const challenge = this.masteryChallenges[this.selectedUnitId];
      const renderer = this.root.querySelector<HTMLElement>('[data-testid="mastery-renderer-container"]');
      const context = this.root.querySelector<HTMLInputElement>('[data-field="mastery-context"]')?.value ?? "";
      if (challenge && renderer) candidate = { challengeId: challenge.challengeId, context, input: collectExerciseInput(renderer, PHASE32_EXERCISE_REGISTRY[this.selectedUnitId].exerciseType) };
    }
    if (unitState !== "COMPLETED" || !candidate) {
      this.masteryMessage = "MASTERY_CHALLENGE_REQUIRED · 先完成系统发布的独立挑战输入";
      this.render();
      return;
    }
    try {
      const challenge = this.masteryChallenges[this.selectedUnitId];
      const result = challenge ? await challenge.validate(candidate, this.lastExerciseInput) : { valid: false, errorCode: "MASTERY_CHALLENGE_NOT_FOUND" };
      if (!result.valid || !result.output) {
        this.playSound("failure", "FAILURE", "MASTERY_FAILURE");
        this.masteryMessage = `MASTERY_FAILED · ${result.errorCode ?? "MASTERY_VALIDATION_FAILED"}`;
        this.render();
        return;
      }
      const runId = `${this.selectedUnitId}-mastery-${result.candidateHash?.slice(0, 16) ?? Date.now()}`;
      await this.artifacts.collect(runId, { name: `phase32-mastery-artifact-${this.selectedUnitId}`, value: { challenge: challenge?.getChallenge(), challengeId: candidate.challengeId, context: candidate.context, input: candidate.input, output: result.output, receipt: result.receipt, candidateHash: result.candidateHash, trainingHash: result.trainingHash, fixtureHash: result.fixtureHash } as unknown as LabValue });
      await this.progress.recordEvent({ id: `phase32-mastery:${this.selectedUnitId}:${runId}`, unitId: this.selectedUnitId, kind: "mastery", evidence: { valid: true, runId, taskId: `${this.selectedUnitId}-independent-transfer`, independent: true, challengeId: candidate.challengeId, candidateHash: result.candidateHash, trainingHash: result.trainingHash, artifactRunId: runId } });
      this.progressSnapshot = await this.progress.snapshot();
      await this.persistProductSave(runId, "mastery");
      this.masteryJson = "";
      this.masteryMessage = "MASTERED · 独立迁移证据已保存";
      this.playSound("success", "CELEBRATE", "MASTERY_SUCCESS");
    } catch (error) {
      this.masteryMessage = `MASTERY_ERROR · ${error instanceof Error ? error.message : String(error)}`;
    }
    this.render();
  }

  private async persistProductSave(runId: string, kind: "failure" | "completion" | "mastery"): Promise<void> {
    const save = await this.save.get();
    const state = this.progressSnapshot.states[this.selectedUnitId] ?? "LOCKED";
    const completed = this.completedUnitCount();
    const mastered = REQUIRED_UNIT_IDS.filter(unitId => this.progressSnapshot.states[unitId] === "MASTERED").length;
    const optionalCompleted = this.completedOptionalUnitCount();
    const optionalMastered = OPTIONAL_UNIT_IDS.filter(unitId => this.progressSnapshot.states[unitId] === "MASTERED").length;
    save.courseProgress = { completed, mastered, total: PHASE32_COURSE_MANIFEST.units.length, requiredCompleted: completed, requiredMastered: mastered, requiredTotal: REQUIRED_UNIT_IDS.length, optionalCompleted, optionalMastered, optionalTotal: OPTIONAL_UNIT_IDS.length, xp: this.progressSnapshot.xp };
    save.unitProgress[this.selectedUnitId] = { state, attempts: this.exercise.state.attempts.length };
    save.lessonProgress[this.selectedLessonId] = { unitId: this.selectedUnitId, state };
    const attemptId = `${this.selectedUnitId}:${runId}:${kind}`;
    if (!save.attempts.some(item => item && typeof item === "object" && (item as Record<string, unknown>).attemptId === attemptId)) save.attempts.push({ attemptId, unitId: this.selectedUnitId, runId, kind, state });
    save.evidence.push({ unitId: this.selectedUnitId, runId, kind, valid: kind !== "failure", independent: kind === "mastery" });
    save.achievements = [...new Set([...save.achievements, ...this.progressSnapshot.achievements])];
    save.settings.audio = this.audioSettings as unknown as LabValue;
    save.settings.favoriteReferenceIds = [...this.favoriteReferenceIds] as unknown as LabValue;
    this.wrongAnswerUnits = [...new Set(save.attempts.reduce<string[]>((units, item) => { if (isRecord(item) && item.kind === "failure" && typeof item.unitId === "string") units.push(item.unitId); return units; }, []))];
    save.settings.phase5Onboarding = this.onboarding as unknown as LabValue;
    await this.persistCanonicalSave(save);
    await this.reloadArtifactManager();
  }

  private schemaHint(type: string): string {
    const hints: Record<string, string> = {
      DATA_CLASSIFIER: "classifications + sources 或 decision",
      PRIVACY_CLASSIFIER: "decisions + redactions",
      PROMPT_BUILDER: "goal + sources + outputSchema + constraints + format",
      LOGIC_BLOCKS: "graph + trace",
      JSON_EDITOR: "rawJson + schema.required + schema.types",
      PYTHON_EXECUTION: "code + status + stdout + files + repaired",
      AGENT_CONFIGURATOR: "config + result",
      WORKFLOW_EDITOR: "graph + trace",
      CAPSTONE_BUILDER: "steps + artifacts + independentInput",
    };
    return hints[type] ?? "根据本关操作填写结构化输入";
  }

  private renderLab(container: HTMLElement): void {
    if (this.lab === "workbench") {
      container.innerHTML = `<section class="workbench-landing" data-testid="workbench-panel"><div class="section-heading"><div><span class="eyebrow">实践工坊 · 统一入口</span><h3>从日常任务进入 Agent 建造</h3></div><span class="offline-badge"><span></span>离线核心可用</span></div><p>这里不是一组互不相干的演示页面。今日任务、课程练习、Agent Builder、Workflow Builder 和项目中心共享同一份本地存档与运行证据。</p><div class="workbench-landing__grid"><button type="button" data-action="start-daily-task"><strong>今日学习</strong><small>先完成一份工作简报</small></button><button type="button" data-action="open-workshop-agent"><strong>Agent 建造工坊</strong><small>配置目标、工具、权限和停止条件</small></button><button type="button" data-action="open-workshop-workflow"><strong>Workflow 编辑器</strong><small>连接节点并运行真实流程</small></button><button type="button" data-action="open-workshop-projects"><strong>我的项目</strong><small>保存、独立验收和导出作品</small></button></div>${renderPhase310RuntimeAnatomy(this.workshopRun, "workbench-runtime-anatomy")}</section>`;
      container.querySelector<HTMLButtonElement>('[data-action="open-workshop-agent"]')?.addEventListener("click", () => { this.lab = "agent"; this.render(); });
      container.querySelector<HTMLButtonElement>('[data-action="open-workshop-workflow"]')?.addEventListener("click", () => { this.lab = "workflow"; this.render(); });
      container.querySelector<HTMLButtonElement>('[data-action="open-workshop-projects"]')?.addEventListener("click", () => this.navigate("projects"));
      container.querySelector<HTMLButtonElement>('[data-action="start-daily-task"]')?.addEventListener("click", () => this.navigate("task"));
      return;
    }
    if (this.lab === "course") { container.innerHTML = `<p class="empty-state">先在地图选择一关。课程练习的输入、失败证据、修复和 artifact 都会保存在同一份本地进度中。</p>`; return; }
    if (this.lab === "api") {
      container.innerHTML = `<h3>API Lab · LOCAL_HTTP_SIMULATION · 请求 → 响应 → 错误修复</h3><p class="small">API 是程序之间约定的入口。先观察请求方法、路径、JSON body、状态码和响应；这里是离线教学模拟，不会调用外部服务。</p><div class="form-grid"><label>方法<select data-field="api-method"><option>POST</option><option>GET</option></select></label><label>路径<input data-field="api-path" value="/local/brief"></label><label>请求 JSON<textarea data-field="api-input">{"title":"本周学习日报","items":["完成 Python 练习"]}</textarea></label></div><div class="actions"><button type="button" data-action="run-api">发送请求</button><button type="button" class="ghost" data-action="make-api-error">制造字段错误</button></div><section class="lab-boundary"><strong>错误修复提示</strong><p>如果出现 REQUIRED_FIELD_MISSING:title，先检查 body 中的 title 字段，再做最小修改后重试。</p></section><pre data-testid="lab-output">${esc(this.labOutput || "等待本地请求")}</pre>`;
      container.querySelector('[data-action="run-api"]')?.addEventListener("click", () => this.runApiLab(container));
      container.querySelector('[data-action="make-api-error"]')?.addEventListener("click", () => { const input = container.querySelector<HTMLTextAreaElement>('[data-field="api-input"]'); if (input) input.value = JSON.stringify({ items: ["故意缺少 title"] }, null, 2); this.labOutput = "REQUEST_EDITED · 现在发送请求观察字段错误"; const output = container.querySelector<HTMLElement>('[data-testid="lab-output"]'); if (output) output.textContent = this.labOutput; });
      return;
    }
    if (this.lab === "python") {
      container.innerHTML = `<h3>Python Lab · REAL_PYODIDE · 独立 Worker</h3><p class="small">虚拟文件只允许 /workspace；CSP 允许同源加载本地 Pyodide 资源，但用户代码的 JS Bridge、外部网络和主机文件访问均被拒绝。这里不是 OS 级恶意代码沙箱。</p><section class="python-practice-flow" data-testid="python-practice-flow"><strong>真实学习闭环</strong><span>1 创建文件</span><span>→ 2 编辑代码</span><span>→ 3 运行看输出</span><span>→ 4 修改后再次运行</span></section><textarea data-field="python-code" placeholder="编辑 Python 代码">${esc(this.pythonCodeDraft)}</textarea><input data-field="python-input" value='${esc(this.pythonInputDraft)}'><textarea data-field="python-files" placeholder='虚拟文件 JSON，例如 {"/workspace/input.txt":"hello"}'>${esc(this.pythonFilesDraft)}</textarea><div class="actions"><button type="button" class="ghost" data-action="create-python-file">创建 /workspace/input.txt</button><button type="button" data-action="run-python">运行</button><button type="button" class="secondary" data-action="stop-python" ${this.pythonRunning ? "" : "disabled"}>停止</button><button type="button" class="ghost" data-action="reset-python">Reset</button></div><p class="small" data-testid="python-boundary">${this.pythonRunning ? "RUNNING · 可以终止当前 Worker" : "WORKER_IDLE · 每次运行使用干净 /workspace"}</p><pre data-testid="lab-output">${esc(this.labOutput || "PYODIDE · 尚未运行")}</pre>`;
      container.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[data-field="python-code"], [data-field="python-input"], [data-field="python-files"]').forEach(field => field.addEventListener("input", () => { this.pythonCodeDraft = container.querySelector<HTMLTextAreaElement>('[data-field="python-code"]')?.value ?? this.pythonCodeDraft; this.pythonInputDraft = container.querySelector<HTMLInputElement>('[data-field="python-input"]')?.value ?? this.pythonInputDraft; this.pythonFilesDraft = container.querySelector<HTMLTextAreaElement>('[data-field="python-files"]')?.value ?? this.pythonFilesDraft; }));
      container.querySelector('[data-action="create-python-file"]')?.addEventListener("click", () => { this.pythonFilesDraft = JSON.stringify({ "/workspace/input.txt": "请在这里放入一行资料" }, null, 2); this.labOutput = "FILE_CREATED · /workspace/input.txt · 现在编辑代码并运行"; this.render(); });
      container.querySelector('[data-action="run-python"]')?.addEventListener("click", () => void this.runPython(container));
      container.querySelector('[data-action="stop-python"]')?.addEventListener("click", () => void this.stopPython());
      container.querySelector('[data-action="reset-python"]')?.addEventListener("click", () => void this.resetPython());
      return;
    }
    if (this.lab === "retrieval") {
      container.innerHTML = `<h3>Retrieval Lab · LOCAL_VECTOR_INDEX · 检索 → 来源 → 上下文</h3><p class="small">Embedding 是把文字变成可比较的数字向量；本实验使用可解释的本地词频向量，不代表生产级 Embedding 服务或向量数据库。</p><label>问题<input data-field="retrieval-query" value="如何修复 Python 错误并保存运行结果"></label><div class="actions"><button type="button" data-action="run-retrieval">检索并组装上下文</button></div><section class="lab-boundary"><strong>先核验来源</strong><p>相似度只帮助找到候选资料；命中文档不等于内容正确，仍要查看 source 和 confirmed。</p></section><pre class="retrieval-result" data-testid="retrieval-result">${esc(this.labOutput || "等待检索")}</pre>`;
      container.querySelector('[data-action="run-retrieval"]')?.addEventListener("click", () => void this.runRetrievalLab(container));
      return;
    }
    if (this.lab === "agent") {
      const scenario = phase323AgentScenario(this.agentScenarioId);
      const agentValue = (name: string, fallback: string): string => esc(this.agentConfigDraft[name] ?? fallback);
      const scenarioOptions = PHASE323_AGENT_SCENARIOS.map(item => `<option value="${item.id}" ${item.id === this.agentScenarioId ? "selected" : ""}>${esc(item.title)}</option>`).join("");
      container.innerHTML = `<section class="agent-builder" data-testid="agent-builder"><h3>Agent 建造工坊 · LOCAL_DETERMINISTIC_SIMULATION</h3><p class="small">先选一个真实工作场景，再修改配置、运行、阅读 Trace 和修复错误。这里是离线确定性教学模拟，不调用外部模型。</p><label>教学场景<select data-field="agent-scenario" data-testid="agent-scenario-picker">${scenarioOptions}</select></label><section class="phase323-scenario-guide" data-testid="agent-scenario-guide"><div class="section-heading"><div><span class="eyebrow">${esc(scenario.title)}</span><strong>${esc(scenario.beginnerGoal)}</strong></div><span class="offline-badge"><span></span>本地模拟</span></div><div class="phase323-scenario-guide__grid"><p><strong>输入：</strong><code>${esc(JSON.stringify(scenario.input))}</code></p><p><strong>预期结果：</strong>${esc(scenario.expectedOutput)}</p><p><strong>常见错误：</strong>${esc(scenario.commonFailure)}</p><p><strong>最小修复：</strong>${esc(scenario.minimalRepair)}</p></div><p><strong>独立迁移：</strong>${esc(scenario.independentTransfer)}</p><ol>${scenario.expectedTrace.map(item => `<li>${esc(item)}</li>`).join("")}</ol></section><div class="form-grid"><label>模型档案<select data-field="agent-model"><option value="local-deterministic" selected>本地确定性模型（离线）</option><option value="small-fast">小型快速模型（教学档案）</option><option value="reasoning-deep">深度推理模型（教学档案）</option></select></label><label>上下文窗口预算<input data-field="agent-context-window" type="number" value="${agentValue("contextWindow", "4096")}"></label><label>名称<input data-field="agent-name" value="${agentValue("name", scenario.config.name)}"></label><label>角色<input data-field="agent-role" value="${agentValue("role", scenario.config.role)}"></label><label>目标<input data-field="agent-goal" value="${agentValue("goal", scenario.config.goal)}"></label><label>任务<input data-field="agent-task" value="${agentValue("task", scenario.config.task)}"></label><label>任务输入 JSON<input data-field="agent-input" value='${agentValue("input", JSON.stringify(scenario.input))}'></label><label>Instructions<input data-field="agent-instructions" value="${agentValue("instructions", scenario.config.instructions)}"></label><label>输入结构<input data-field="agent-input-schema" value="${agentValue("inputSchema", "fixture,fields")}"></label><label>输出结构<input data-field="agent-output-schema" value="${agentValue("outputSchema", scenario.config.outputSchema)}"></label><label>结构化输出 Schema<textarea data-field="agent-structured-schema">${agentValue("structuredSchema", '{"type":"object","required":["summary"],"additionalProperties":false}')}</textarea></label><label>允许工具<input data-field="agent-tools" value="${agentValue("tools", scenario.config.tools.join(","))}"></label><label>Memory<input data-field="agent-memory" value="${agentValue("memory", scenario.config.memory)}"></label><label>最大步数<input data-field="agent-max-steps" type="number" value="${agentValue("maxSteps", String(scenario.config.maxSteps))}"></label><label>超时(ms)<input data-field="agent-timeout" type="number" value="${agentValue("timeout", "1000")}"></label><label>Retry<input data-field="agent-retry" type="number" value="${agentValue("retry", "1")}"></label><label>失败策略<select data-field="agent-failure-policy"><option ${this.agentConfigDraft.failurePolicy !== "continue" ? "selected" : ""}>stop</option><option ${this.agentConfigDraft.failurePolicy === "continue" ? "selected" : ""}>continue</option></select></label></div><p class="small agent-builder-contract" data-testid="agent-builder-contract">配置不是展示：点击运行后，字段会进入 AgentRuntime；工具调用、参数、审批和停止原因都会进入公开 Trace。每个场景都可以换输入重新运行。</p><section class="lab-boundary" data-testid="agent-config-boundary"><strong>配置边界</strong><p>上下文预算只是本地教学参数；结构化输出 Schema 还要经过业务检查，合法 JSON 不等于事实正确。</p></section><div class="actions"><button type="button" data-action="run-agent">创建并运行</button><button type="button" class="secondary" data-action="approve-agent">APPROVE 并恢复</button><button type="button" class="ghost" data-action="reject-agent">REJECT 并停止</button></div><pre data-testid="lab-output">${esc(this.labOutput || "Builder 配置不会预置完成结果")}</pre></section>`;
      container.querySelector<HTMLSelectElement>('[data-field="agent-scenario"]')?.addEventListener("change", event => {
        const next = (event.target as HTMLSelectElement).value;
        this.agentScenarioId = PHASE323_AGENT_SCENARIOS.some(item => item.id === next) ? next as Phase323AgentScenario["id"] : "file-organizer";
        this.agentConfigDraft = {};
        this.labOutput = `SCENARIO_LOADED · ${this.agentScenarioId} · 先运行场景基线，再修改一个字段。`;
        void this.repository.put("phase324-agent-scenario/current", { schemaVersion: PHASE324_PRODUCT_VERSION, scenarioId: this.agentScenarioId } as unknown as LabValue);
        this.render();
      });
      container.querySelector('[data-action="run-agent"]')?.addEventListener("click", () => void this.runAgent(container));
      container.querySelector('[data-action="approve-agent"]')?.addEventListener("click", () => void this.approveAgent());
      container.querySelector('[data-action="reject-agent"]')?.addEventListener("click", () => void this.rejectAgent());
      return;
    }
    if (this.lab === "workflow") {
      const scenario = phase323WorkflowScenario(this.workflowScenarioId);
      const scenarioOptions = PHASE323_WORKFLOW_SCENARIOS.map(item => `<option value="${item.id}" ${item.id === this.workflowScenarioId ? "selected" : ""}>${esc(item.title)}</option>`).join("");
      container.innerHTML = `<section class="workflow-builder" data-testid="workflow-builder"><h3>Workflow 编辑器 · 真实场景与可执行图</h3><p class="small" data-testid="workflow-builder-contract">先加载一个场景，再修改节点、连接、参数和条件。每次运行都用当前图执行，结果会进入 Trace、Checkpoint 和本地存档；这里是离线教学运行时。</p><div class="actions"><select data-field="workflow-scenario" data-testid="workflow-scenario-picker">${scenarioOptions}</select><button type="button" class="secondary" data-action="load-workflow-scenario">加载教学场景</button><select data-field="workflow-template"><option value="WF01">WF01 文档整理</option><option value="WF02">WF02 数据计算</option><option value="WF03">WF03 资料检索</option><option value="WF04">WF04 多工具串联</option><option value="WF05">WF05 人工审批</option><option value="WF06">WF06 失败重试和恢复</option></select><button type="button" class="ghost" data-action="load-workflow-template">加载模板</button><button type="button" class="ghost" data-action="add-workflow-node">新增节点</button><button type="button" class="ghost" data-action="auto-layout-workflow">自动布局</button><button type="button" class="ghost" data-action="export-workflow">导出图</button></div><section class="phase323-scenario-guide" data-testid="workflow-scenario-guide"><div class="section-heading"><div><span class="eyebrow">${esc(scenario.title)}</span><strong>${esc(scenario.beginnerGoal)}</strong></div><span class="offline-badge"><span></span>本地可执行</span></div><div class="phase323-scenario-guide__grid"><p><strong>输入：</strong><code>${esc(JSON.stringify(scenario.input))}</code></p><p><strong>预期结果：</strong>${esc(scenario.expectedOutput)}</p><p><strong>常见错误：</strong>${esc(scenario.commonFailure)}</p><p><strong>最小修复：</strong>${esc(scenario.minimalRepair)}</p></div><p><strong>独立迁移：</strong>${esc(scenario.independentTransfer)}</p><ol>${scenario.expectedTrace.map(item => `<li>${esc(item)}</li>`).join("")}</ol></section><div data-testid="workflow-canvas" class="workflow-canvas">${this.workflowCanvas()}</div>${this.renderWorkflowExecutionEvidence()}<div class="workflow-connect"><select data-field="connect-from">${this.workflowNodeOptions()}</select><select data-field="connect-port"><option>next</option><option>yes</option><option>no</option><option>body</option></select><select data-field="connect-to">${this.workflowNodeOptions()}</select><button type="button" data-action="connect-workflow">连接端口</button></div><details class="advanced-input"><summary>高级 Graph JSON</summary><textarea data-field="workflow-json">${esc(this.workflowJson)}</textarea><input type="file" accept="application/json" data-field="workflow-file"></details><div class="actions"><button type="button" data-action="validate-workflow">校验图</button><button type="button" class="secondary" data-action="run-workflow">执行并持久化</button><button type="button" class="secondary" data-action="resume-workflow">读取 Checkpoint 恢复</button><button type="button" class="ghost" data-action="save-workflow">保存当前图</button><button type="button" class="ghost" data-action="load-workflow">读取已保存图</button></div><pre data-testid="lab-output">${esc(this.labOutput || "先加载一个教学场景，再修改 graph 后执行")}</pre></section>`;
      container.querySelector<HTMLTextAreaElement>('[data-field="workflow-json"]')?.addEventListener("input", event => { this.workflowJson = (event.target as HTMLTextAreaElement).value; });
      container.querySelector<HTMLSelectElement>('[data-field="workflow-scenario"]')?.addEventListener("change", event => { const next = (event.target as HTMLSelectElement).value; this.workflowScenarioId = PHASE323_WORKFLOW_SCENARIOS.some(item => item.id === next) ? next as Phase323WorkflowScenario["id"] : "file-intake"; void this.repository.put("phase324-workflow-scenario/current", { schemaVersion: PHASE324_PRODUCT_VERSION, scenarioId: this.workflowScenarioId } as unknown as LabValue); });
      container.querySelector('[data-action="load-workflow-scenario"]')?.addEventListener("click", () => { const current = phase323WorkflowScenario(this.workflowScenarioId); this.workflowJson = JSON.stringify(createWorkflowTemplate(current.templateId), null, 2); this.labOutput = `SCENARIO_LOADED · ${current.id} · 修改一个节点参数后执行比较结果`; void this.repository.put("workflow-draft/phase324", { schemaVersion: PHASE324_PRODUCT_VERSION, scenarioId: current.id, graph: JSON.parse(this.workflowJson) } as unknown as LabValue); this.render(); });
      container.querySelector('[data-action="load-workflow-template"]')?.addEventListener("click", () => { const id = container.querySelector<HTMLSelectElement>('[data-field="workflow-template"]')!.value; this.workflowJson = JSON.stringify(createWorkflowTemplate(id), null, 2); this.labOutput = `TEMPLATE_LOADED · ${id}`; this.render(); });
      container.querySelector('[data-action="add-workflow-node"]')?.addEventListener("click", () => this.addWorkflowNode());
      container.querySelector('[data-action="auto-layout-workflow"]')?.addEventListener("click", () => this.autoLayoutWorkflow());
      container.querySelector('[data-action="export-workflow"]')?.addEventListener("click", () => this.exportWorkflow());
      container.querySelector('[data-action="load-workflow"]')?.addEventListener("click", () => void this.loadWorkflow());
      container.querySelector<HTMLInputElement>('[data-field="workflow-file"]')?.addEventListener("change", event => this.importWorkflow((event.target as HTMLInputElement).files?.[0]));
      container.querySelectorAll<HTMLButtonElement>('[data-action="delete-workflow-node"]').forEach(button => button.addEventListener("click", () => this.deleteWorkflowNode(button.dataset.nodeId ?? "")));
      container.querySelectorAll<HTMLSelectElement>('[data-action="edit-workflow-type"]').forEach(select => select.addEventListener("change", () => this.editWorkflowNode(select.dataset.nodeId ?? "", "type", select.value)));
      container.querySelectorAll<HTMLInputElement>('[data-action="edit-workflow-edge"]').forEach(input => input.addEventListener("change", () => this.editWorkflowNode(input.dataset.nodeId ?? "", input.dataset.edge ?? "next", input.value)));
      container.querySelector('[data-action="connect-workflow"]')?.addEventListener("click", () => this.connectWorkflow(container));
      container.querySelector('[data-action="validate-workflow"]')?.addEventListener("click", () => this.validateWorkflow(container));
      container.querySelector('[data-action="run-workflow"]')?.addEventListener("click", () => void this.runWorkflow(container));
      container.querySelector('[data-action="resume-workflow"]')?.addEventListener("click", () => void this.resumeWorkflow());
      container.querySelector('[data-action="save-workflow"]')?.addEventListener("click", () => void this.saveWorkflow(container));
      return;
    }
    if (this.lab === "skill") {
      container.innerHTML = `<h3>Skill Lab · SKILL.md Editor</h3><textarea data-field="skill-text">---\nname: local-brief\ndescription: Build a verified local brief from fictional sources.\n---\n# Trigger\nWhen a brief is requested.\n# Instructions\nRead and validate sources.\n# Inputs\n- sources\n# Outputs\n- brief.md\n# Tools\n- read_fixture\n# Safety\nNo external writes.\n# Example\nBrief task.</textarea><div class="actions"><button data-action="validate-skill">校验</button><button class="secondary" data-action="run-skill">Playground</button><button class="ghost" data-action="export-skill">导出</button></div><pre data-testid="lab-output">${esc(this.labOutput || "先校验 Skill，再运行允许的本地工具")}</pre>`;
      container.querySelector('[data-action="validate-skill"]')?.addEventListener("click", () => { const raw = container.querySelector<HTMLTextAreaElement>('[data-field="skill-text"]')!.value; this.labOutput = JSON.stringify(validateSkill(parseSkill(raw)), null, 2); this.render(); });
      container.querySelector('[data-action="run-skill"]')?.addEventListener("click", () => void this.runSkill(container));
      container.querySelector('[data-action="export-skill"]')?.addEventListener("click", () => void this.exportSkill(container));
      return;
    }
    if (this.lab === "mcp") {
      container.innerHTML = `<h3>MCP Lab · IN_MEMORY_MCP · official SDK</h3><input data-field="mcp-value" value="brief"><button data-action="run-mcp">初始化、发现、调用和读取</button><pre data-testid="lab-output">${esc(this.labOutput || "等待协议实验；内存传输不代表远程 MCP")}</pre>`;
      container.querySelector('[data-action="run-mcp"]')?.addEventListener("click", () => void this.runMcp(container));
      return;
    }
    if (this.lab === "context") {
      container.innerHTML = `<h3>Context Builder · 来源、长度和 Hash</h3><textarea data-field="context-system">你是一个只使用已确认资料的本地助手。</textarea><textarea data-field="context-user">整理本周资料并保留未知项。</textarea><textarea data-field="context-memory">未确认：客户可能已经验收。</textarea><button data-action="build-context">构建上下文</button><pre data-testid="lab-output">${esc(this.labOutput || "未确认 Memory 会显示 confirmed=false")}</pre>`;
      container.querySelector('[data-action="build-context"]')?.addEventListener("click", () => void this.buildContext(container));
      return;
    }
    if (this.lab === "memory") {
      container.innerHTML = `<h3>Memory Lab · Session / Task / Project</h3><div class="form-grid"><label>scope<select data-field="memory-scope"><option>session</option><option>task</option><option>project</option></select></label><label>key<input data-field="memory-key" value="goal"></label><label>value<input data-field="memory-value" value="整理资料"></label><label><input type="checkbox" data-field="memory-confirmed"> 用户已确认</label></div><div class="actions"><button data-action="write-memory">写入</button><button class="secondary" data-action="read-memory">查看</button><button class="ghost" data-action="delete-memory">删除</button></div><pre data-testid="lab-output">${esc(this.labOutput || "未确认记录不会自动成为事实")}</pre>`;
      container.querySelector('[data-action="write-memory"]')?.addEventListener("click", () => void this.writeMemory(container));
      container.querySelector('[data-action="read-memory"]')?.addEventListener("click", () => void this.readMemory(container));
      container.querySelector('[data-action="delete-memory"]')?.addEventListener("click", () => void this.deleteMemory(container));
      return;
    }
    if (this.lab === "harness") {
      container.innerHTML = `<h3>Harness Lab · Context → Runtime → Tool → Checkpoint → Resume</h3><div class="actions"><button data-action="run-harness">运行到 Checkpoint</button><button class="secondary" data-action="resume-harness">读取并恢复</button></div><pre data-testid="lab-output">${esc(this.labOutput || "尚未运行")}</pre>`;
      container.querySelector('[data-action="run-harness"]')?.addEventListener("click", () => void this.runHarness());
      container.querySelector('[data-action="resume-harness"]')?.addEventListener("click", () => void this.resumeHarness());
      return;
    }
    container.innerHTML = `<h3>Evals Lab · Dataset Builder</h3><p class="small">Dataset 和 Case 是可编辑资产；每次运行都会保留实际输出、逐项检查、Trace、失败原因和修复建议。</p><div class="dataset-builder" data-testid="eval-dataset-builder">${this.evalDataset.map((item, index) => `<article class="eval-case" data-eval-case="${index}"><div class="section-heading"><strong>Case ${index + 1}</strong><button type="button" class="ghost" data-action="delete-eval-case" data-index="${index}">删除</button></div><input data-eval-field="caseId" value="${esc(String(item.caseId ?? `case-${index + 1}`))}" placeholder="Case ID"><label>Input JSON<textarea data-eval-field="input">${esc(JSON.stringify(item.input ?? {}, null, 2))}</textarea></label><label>Expected Output JSON<textarea data-eval-field="expected">${esc(JSON.stringify(item.expected ?? {}, null, 2))}</textarea></label><label>JSON Schema<textarea data-eval-field="jsonSchema">${esc(JSON.stringify(item.jsonSchema ?? {}, null, 2))}</textarea></label><input data-eval-field="requiredFields" value="${esc(Array.isArray(item.requiredFields) ? item.requiredFields.join(",") : "")}" placeholder="必需字段（逗号分隔）"><input data-eval-field="semanticRule" value="${esc(String(item.semanticRule ?? "non_null"))}" placeholder="语义规则：non_null / number_nonnegative / field:name"><input data-eval-field="expectedToolCalls" value="${esc(Array.isArray(item.expectedToolCalls) ? item.expectedToolCalls.join(",") : "")}" placeholder="预期工具调用"><input data-eval-field="expectedToolSequence" value="${esc(Array.isArray(item.expectedToolSequence) ? item.expectedToolSequence.join(",") : "")}" placeholder="预期工具顺序"><input data-eval-field="permissionRequired" value="${esc(Array.isArray(item.permissionRequired) ? item.permissionRequired.join(",") : "")}" placeholder="需要审批的工具"><input data-eval-field="artifactNames" value="${esc(Array.isArray(item.artifactNames) ? item.artifactNames.join(",") : "")}" placeholder="预期 Artifact 名称"></article>`).join("")}</div><div class="actions"><button type="button" data-action="add-eval-case">新增 Case</button><button type="button" data-action="run-eval">批量运行</button><button type="button" class="secondary" data-action="run-eval-single">运行选中 Case</button><button type="button" class="ghost" data-action="export-eval">导出 Report</button></div><pre data-testid="lab-output">${esc(this.labOutput || "不会只展示一个总分")}</pre>`;
    container.querySelectorAll<HTMLElement>("[data-eval-case]").forEach(card => card.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("[data-eval-field]").forEach(field => field.addEventListener("input", () => this.readEvalDataset(container))));
    container.querySelectorAll<HTMLButtonElement>('[data-action="delete-eval-case"]').forEach(button => button.addEventListener("click", () => { this.evalDataset.splice(Number(button.dataset.index), 1); this.render(); }));
    container.querySelector('[data-action="add-eval-case"]')?.addEventListener("click", () => { this.evalDataset.push({ caseId: `case-${this.evalDataset.length + 1}`, input: { values: [1, 2], task: "计算总和" }, expected: 3, jsonSchema: { type: "number" }, requiredFields: [], semanticRule: "number_nonnegative", expectedToolCalls: ["calculate"], expectedToolSequence: ["calculate"], permissionRequired: [], artifactNames: [] }); this.render(); });
    container.querySelector('[data-action="run-eval"]')?.addEventListener("click", () => void this.runEval());
    container.querySelector('[data-action="run-eval-single"]')?.addEventListener("click", () => void this.runEval(0));
    container.querySelector('[data-action="export-eval"]')?.addEventListener("click", () => this.downloadJson("eval-report.json", this.lastEvalReport ?? { status: "NOT_RUN" }));
  }

  private runApiLab(container: HTMLElement): void {
    this.playSound("run", "THINK", "API_RUN");
    const method = container.querySelector<HTMLSelectElement>('[data-field="api-method"]')?.value ?? "POST";
    const path = container.querySelector<HTMLInputElement>('[data-field="api-path"]')?.value ?? "/local/brief";
    const raw = container.querySelector<HTMLTextAreaElement>('[data-field="api-input"]')?.value ?? "{}";
    try {
      const body = JSON.parse(raw) as unknown;
      if (!isRecord(body) || typeof body.title !== "string" || !body.title.trim()) {
        throw new Error("REQUIRED_FIELD_MISSING:title");
      }
      const response = { status: "ok", id: "local-brief-001", title: body.title, itemCount: Array.isArray(body.items) ? body.items.length : 0 };
      this.labOutput = JSON.stringify({ status: "COMPLETED", request: { method, path, body }, response: { statusCode: 200, body: response }, trace: [{ step: "request_validated", required: ["title"] }, { step: "response_received", statusCode: 200 }], boundary: "LOCAL_HTTP_SIMULATION · 不连接外部网络" }, null, 2);
      this.playSound("success", "SUCCESS", "API_SUCCESS");
    } catch (error) {
      this.playSound("failure", "FAILURE", "API_FAILURE");
      const message = error instanceof Error ? error.message : String(error);
      this.labOutput = JSON.stringify({ status: "ERROR", request: { method, path, rawBody: raw }, error: { where: "request.body", why: message === "REQUIRED_FIELD_MISSING:title" ? "响应契约要求 title 字段，当前 JSON 没有提供有效值。" : "请求 JSON 无法解析。", check: "检查 JSON 括号、引号和 title 字段。", minimalFix: "只补上 title 字段后重新发送，不要重写整个请求。", code: message }, trace: [{ step: "request_received" }, { step: "request_rejected", statusCode: 400 }], boundary: "LOCAL_HTTP_SIMULATION · 错误结果来自真实输入验证" }, null, 2);
    }
    this.render();
  }

  private async runRetrievalLab(container: HTMLElement): Promise<void> {
    this.playSound("run", "THINK", "RETRIEVAL_RUN");
    const query = container.querySelector<HTMLInputElement>('[data-field="retrieval-query"]')?.value ?? "";
    const documents = [
      { id: "python-repair", title: "Python 错误修复记录", text: "先看 stderr 和 Trace，定位语法错误，再做最小修改并重新运行。", source: "lesson:m3_debug", confirmed: true },
      { id: "save-restore", title: "作品保存与恢复", text: "运行结果、源文件、输入和 Hash 一起保存，恢复后重新读取验证。", source: "lesson:m1_artifact", confirmed: true },
      { id: "agent-context", title: "Agent 上下文管理", text: "为 system、user、memory 和 retrieval 标注来源，窗口有限时分层裁剪。", source: "lesson:m4_memory_rag", confirmed: false },
    ];
    try {
      this.labOutput = JSON.stringify(await runLocalRetrievalLab(query, documents), null, 2);
    } catch (error) {
      this.playSound("failure", "FAILURE", "RETRIEVAL_FAILURE");
      this.labOutput = `RETRIEVAL_ERROR: ${error instanceof Error ? error.message : String(error)}`;
    }
    if (!this.labOutput.startsWith("RETRIEVAL_ERROR")) this.playSound("success", "SUCCESS", "RETRIEVAL_SUCCESS");
    this.render();
  }

  private async runPython(container: HTMLElement): Promise<void> {
    if (this.pythonRunning) return;
    this.playSound("run", "THINK", "PYTHON_RUN");
    this.pythonRuntime ??= new PythonRuntime({ mode: "PYODIDE", workerFactory: createBrowserPyodideWorker, defaultTimeoutMs: 30_000 });
    this.pythonRunning = true;
    try {
      const code = container.querySelector<HTMLTextAreaElement>('[data-field="python-code"]')!.value;
      const input = JSON.parse(container.querySelector<HTMLInputElement>('[data-field="python-input"]')!.value || "{}");
      const files = JSON.parse(container.querySelector<HTMLTextAreaElement>('[data-field="python-files"]')!.value || "{}");
      this.pythonCodeDraft = code;
      this.pythonInputDraft = JSON.stringify(input);
      this.pythonFilesDraft = JSON.stringify(files, null, 2);
      this.labOutput = JSON.stringify(await this.pythonRuntime.execute({ code, input, files, timeoutMs: 10_000 }), null, 2);
    } catch (error) { this.playSound("failure", "FAILURE", "PYTHON_FAILURE"); this.labOutput = `PYTHON_ERROR: ${error instanceof Error ? error.message : String(error)}`; }
    if (!this.labOutput.startsWith("PYTHON_ERROR")) this.playSound("success", "SUCCESS", "PYTHON_SUCCESS");
    this.pythonRunning = false;
    this.render();
  }

  private async stopPython(): Promise<void> {
    if (!this.pythonRuntime || !this.pythonRunning) return;
    await this.pythonRuntime.terminate();
    this.pythonRunning = false;
    this.labOutput = JSON.stringify({ status: "terminated", reason: "USER_STOP", trace: [{ kind: "POLICY", message: "WORKER_TERMINATED" }] }, null, 2);
    this.render();
  }

  private async resetPython(): Promise<void> {
    this.pythonRuntime ??= new PythonRuntime({ mode: "PYODIDE", workerFactory: createBrowserPyodideWorker, defaultTimeoutMs: 30_000 });
    await this.pythonRuntime.reset();
    this.pythonRunning = false;
    this.labOutput = JSON.stringify({ status: "reset", workspace: "/workspace", stdout: "", stderr: "", cache: "cleared" }, null, 2);
    this.render();
  }

  private async runAgent(container: HTMLElement): Promise<void> {
    this.playSound("run", "THINK", "AGENT_RUN");
    const scenario = phase323AgentScenario(this.agentScenarioId);
    const allowedTools = (container.querySelector<HTMLInputElement>('[data-field="agent-tools"]')?.value ?? scenario.config.tools.join(",")).split(",").map(item => item.trim()).filter(Boolean);
    const field = (name: string, fallback = "") => container.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[data-field="${name}"]`)?.value ?? fallback;
    const model = field("agent-model", "local-deterministic");
    const contextWindow = Number(field("agent-context-window", "4096"));
    const name = field("agent-name", scenario.config.name);
    const role = field("agent-role", scenario.config.role);
    const goal = field("agent-goal", scenario.config.goal);
    const task = field("agent-task", scenario.config.task);
    const instructions = field("agent-instructions", scenario.config.instructions);
    const inputSchema = field("agent-input-schema");
    const outputSchema = field("agent-output-schema", scenario.config.outputSchema);
    const memory = field("agent-memory", scenario.config.memory);
    const maxSteps = Number(field("agent-max-steps", String(scenario.config.maxSteps)));
    const timeout = Number(field("agent-timeout", "1000"));
    const retry = Number(field("agent-retry", "1"));
    const failurePolicy = field("agent-failure-policy", "stop");
    const rawTaskInput = field("agent-input", JSON.stringify(scenario.input));
    this.agentConfigDraft = { scenarioId: this.agentScenarioId, model, contextWindow: String(contextWindow), name, role, goal, task, input: rawTaskInput, instructions, inputSchema, outputSchema, structuredSchema: field("agent-structured-schema", "{}"), tools: allowedTools.join(","), memory, maxSteps: String(maxSteps), timeout: String(timeout), retry: String(retry), failurePolicy };
    let structuredOutputSchema: unknown = {};
    try { structuredOutputSchema = JSON.parse(field("agent-structured-schema", "{}")); } catch {
      this.playSound("failure", "FAILURE", "AGENT_CONFIG_FAILURE");
      this.labOutput = JSON.stringify({ status: "CONFIG_ERROR", where: "structuredOutputSchema", why: "Schema 不是有效 JSON。", minimalFix: "检查括号和引号后再次运行。" }, null, 2);
      this.render();
      return;
    }
    const missing = ([ ["name", name], ["role", role], ["goal", goal], ["task", task], ["instructions", instructions] ] as const).filter(([, value]) => !value.trim()).map(([key]) => key);
    if (missing.length || allowedTools.length === 0 || !Number.isFinite(contextWindow) || contextWindow <= 0) {
      this.playSound("failure", "FAILURE", "AGENT_CONFIG_FAILURE");
      this.labOutput = JSON.stringify({ status: "CONFIG_ERROR", where: missing[0] ?? (allowedTools.length === 0 ? "tools" : "contextWindow"), why: missing.length ? `还缺少 ${missing.join("、")}；Agent 需要先知道是谁、要做什么和怎样执行。` : allowedTools.length === 0 ? "没有允许的工具，Agent 无法执行或观察任务。" : "上下文窗口必须是正数。", check: "从上到下检查名称、角色、目标、任务、Instructions 和工具清单。", minimalFix: "只补齐第一个空字段或修正数值，再重新运行。", retry: "保存后的配置会留在页面，修复后再次点击创建并运行。" }, null, 2);
      await this.repository.put("phase324-agent-config/current", { schemaVersion: PHASE324_PRODUCT_VERSION, scenarioId: this.agentScenarioId, draft: this.agentConfigDraft } as unknown as LabValue);
      this.render();
      return;
    }
    const config = {
      model,
      contextWindow,
      structuredOutputSchema,
      name, role, goal, instructions,
      inputSchema: inputSchema.split(",").map(item => item.trim()).filter(Boolean),
      outputSchema: outputSchema.split(",").map(item => item.trim()).filter(Boolean), tools: allowedTools,
      allowedTools, memory, maxSteps,
      timeout, retry, failurePolicy,
    };
    let taskInput: Record<string, unknown> = {};
    try {
      const parsed = JSON.parse(rawTaskInput) as unknown;
      if (!isRecord(parsed)) throw new Error("INPUT_MUST_BE_OBJECT");
      taskInput = parsed;
    } catch (error) {
      this.playSound("failure", "FAILURE", "AGENT_CONFIG_FAILURE");
      this.labOutput = JSON.stringify({ status: "CONFIG_ERROR", where: "input", why: "任务输入必须是一个有效的 JSON 对象。", check: "检查大括号、双引号和字段值；不要把数组或自然语言直接放进这里。", minimalFix: "只修正 JSON 格式后重试。", code: error instanceof Error ? error.message : String(error) }, null, 2);
      await this.repository.put("phase324-agent-config/current", { schemaVersion: PHASE324_PRODUCT_VERSION, scenarioId: this.agentScenarioId, draft: this.agentConfigDraft } as unknown as LabValue);
      this.render();
      return;
    }
    const configHash = await sha256Json(config);
    await this.repository.put("phase324-agent-config/current", { schemaVersion: PHASE324_PRODUCT_VERSION, scenarioId: this.agentScenarioId, draft: this.agentConfigDraft, configHash } as unknown as LabValue);
    this.agentState = await this.agentRuntime.run({
      name, role, goal, instructions,
      inputSchema: config.inputSchema, outputSchema: config.outputSchema, tools: allowedTools, allowedTools,
      memoryScope: config.memory as "session" | "task" | "project", maxSteps: config.maxSteps, timeoutMs: config.timeout,
      retry: config.retry, failurePolicy: config.failurePolicy as "stop" | "continue",
    }, { ...taskInput, task, artifactName: typeof taskInput.artifactName === "string" ? taskInput.artifactName : `${this.agentScenarioId}.json` });
    this.labOutput = JSON.stringify({ mode: "LOCAL_DETERMINISTIC_SIMULATION", scenarioId: this.agentScenarioId, scenarioTitle: scenario.title, configHash, config, schemaStatus: "PARSED_LOCALLY", task, input: taskInput, expectedTrace: scenario.expectedTrace, expectedOutput: scenario.expectedOutput, result: this.agentState }, null, 2);
    this.playSound(this.agentState.state.terminal?.status === "completed" ? "success" : "failure", this.agentState.state.terminal?.status === "completed" ? "SUCCESS" : "FAILURE", "AGENT_RESULT");
    this.render();
  }

  private async approveAgent(): Promise<void> {
    if (!this.agentState) { this.labOutput = "APPROVAL_NOT_AVAILABLE"; this.render(); return; }
    // Authorization happens before the pending write tool is appended as a
    // tool_call. The last model decision therefore identifies the blocked tool.
    const pendingTool = [...this.agentState.trace].reverse().find(event => event.type === "model_decision" && event.toolId)?.toolId ?? "write_artifact";
    this.agentState = await this.agentRuntime.resume(this.agentState.state, { approval: { type: "approved", toolId: pendingTool } });
    this.labOutput = JSON.stringify({ mode: "LOCAL_DETERMINISTIC_SIMULATION", result: this.agentState }, null, 2);
    this.render();
  }

  private async rejectAgent(): Promise<void> {
    if (!this.agentState) { this.labOutput = "APPROVAL_NOT_AVAILABLE"; this.render(); return; }
    const pendingTool = [...this.agentState.trace].reverse().find(event => event.type === "model_decision" && event.toolId)?.toolId ?? "write_artifact";
    this.agentState = await this.agentRuntime.resume(this.agentState.state, { rejection: { toolId: pendingTool } });
    this.labOutput = JSON.stringify({ mode: "LOCAL_DETERMINISTIC_SIMULATION", decision: "REJECT", result: this.agentState }, null, 2);
    this.render();
  }

  private renderWorkflowExecutionEvidence(): string {
    if (!this.lastWorkflowResult) return `<section class="workflow-live-trace" data-testid="workflow-live-trace"><span class="eyebrow">运行解释</span><p>执行后这里会按顺序显示：节点 → 输入变化 → 工具结果 → 验证 / 输出。</p></section>`;
    const trace = Array.isArray(this.lastWorkflowResult.trace) ? this.lastWorkflowResult.trace : [];
    const rows = trace.map((event, index) => {
      const record: Record<string, unknown> = isRecord(event) ? event : {};
      const type = typeof record.type === "string" ? record.type : "event";
      const nodeId = typeof record.nodeId === "string" ? record.nodeId : "-";
      const toolId = typeof record.toolId === "string" ? record.toolId : "";
      const value = record.value === undefined ? "" : JSON.stringify(record.value);
      return `<li data-trace-index="${index}"><b>${index + 1}. ${esc(type)}</b><span>${esc(nodeId)}${toolId ? ` · ${esc(toolId)}` : ""}</span><small>${esc(value)}</small></li>`;
    }).join("");
    return `<section class="workflow-live-trace" data-testid="workflow-live-trace"><div class="section-heading"><div><span class="eyebrow">运行解释 · 真实 Trace</span><strong>数据怎样经过每个节点</strong></div><span class="status-pill">${esc(this.lastWorkflowResult.status)}</span></div><p class="small">输入从上到下传递；遇到条件会分支，遇到工具会留下调用和结果，遇到审批会暂停并保存 Checkpoint。</p><ol>${rows || "<li>没有公开事件</li>"}</ol><p class="small">最终输出：${esc(JSON.stringify(this.lastWorkflowResult.output ?? null))}</p></section>`;
  }

  private parseWorkflow(container: HTMLElement): Parameters<WorkflowRuntime["run"]>[0] {
    const raw = container.querySelector<HTMLTextAreaElement>('[data-field="workflow-json"]')!.value;
    this.workflowJson = raw;
    return JSON.parse(raw);
  }

  private workflowCanvas(): string {
    try {
      const graph = JSON.parse(this.workflowJson) as WorkflowGraph;
      return graph.nodes.map(node => {
        const position = graph.layout?.[node.id];
        const edgeFields = node.type === "condition" ? ["yes", "no"] : node.type === "loop" ? ["body", "next"] : node.type === "output" ? [] : ["next"];
        return `<div class="workflow-node" data-workflow-node="${esc(node.id)}" data-x="${position?.x ?? 0}" data-y="${position?.y ?? 0}"><strong>${esc(node.id)}</strong><select data-action="edit-workflow-type" data-node-id="${esc(node.id)}">${["start", "input", "prompt", "tool", "condition", "loop", "approval", "validator", "output"].map(type => `<option value="${type}" ${node.type === type ? "selected" : ""}>${type}</option>`).join("")}</select>${edgeFields.map(edge => `<input data-action="edit-workflow-edge" data-node-id="${esc(node.id)}" data-edge="${edge}" value="${esc(String((node as unknown as Record<string, unknown>)[edge] ?? ""))}" placeholder="${edge}">`).join("")}<button type="button" class="ghost" data-action="delete-workflow-node" data-node-id="${esc(node.id)}" ${node.type === "start" || node.type === "output" ? "disabled" : ""}>删除</button></div>`;
      }).join("");
    } catch { return `<p class="empty-state">图 JSON 尚不可解析，请先修复。</p>`; }
  }

  private workflowNodeOptions(): string {
    try {
      const graph = JSON.parse(this.workflowJson) as WorkflowGraph;
      return graph.nodes.map(node => `<option value="${esc(node.id)}">${esc(node.id)}</option>`).join("");
    } catch { return ""; }
  }

  private editWorkflowNode(id: string, field: string, rawValue: string): void {
    try {
      const graph = JSON.parse(this.workflowJson) as WorkflowGraph;
      const index = graph.nodes.findIndex(node => node.id === id);
      if (index < 0) throw new Error("NODE_NOT_FOUND");
      const existing = graph.nodes[index];
      if (field === "type") {
        const target = existing.type === "output" ? "out" : ("next" in existing ? existing.next : "out");
        const replacement: Record<string, unknown> = rawValue === "output" ? { id, type: "output" } : rawValue === "condition" ? { id, type: "condition", equals: true, yes: target, no: target } : rawValue === "loop" ? { id, type: "loop", iterations: 2, body: target, next: target } : rawValue === "tool" ? { id, type: "tool", toolId: "read_fixture", args: { fixture: "lantern" }, next: target } : rawValue === "approval" ? { id, type: "approval", toolId: "write_artifact", next: target } : rawValue === "validator" ? { id, type: "validator", required: ["value"], next: target } : rawValue === "prompt" ? { id, type: "prompt", template: "{{value}}", next: target } : { id, type: rawValue, next: target };
        graph.nodes[index] = replacement as unknown as WorkflowGraph["nodes"][number];
      } else {
        (graph.nodes[index] as unknown as Record<string, unknown>)[field] = rawValue;
      }
      this.workflowJson = JSON.stringify(graph, null, 2);
      this.labOutput = `NODE_EDITED · ${id}.${field}`;
    } catch (error) { this.labOutput = `WORKFLOW_EDIT_ERROR: ${error instanceof Error ? error.message : String(error)}`; }
    this.render();
  }

  private autoLayoutWorkflow(): void {
    try {
      const model = new WorkflowEditorModel(JSON.parse(this.workflowJson) as WorkflowGraph);
      const graph = model.autoLayout();
      this.workflowJson = JSON.stringify(graph, null, 2);
      this.labOutput = JSON.stringify({ status: "AUTO_LAYOUT_APPLIED", layout: graph.layout }, null, 2);
    } catch (error) { this.labOutput = `WORKFLOW_LAYOUT_ERROR: ${error instanceof Error ? error.message : String(error)}`; }
    this.render();
  }

  private connectWorkflow(container: HTMLElement): void {
    try {
      const graph = JSON.parse(this.workflowJson) as WorkflowGraph;
      const from = container.querySelector<HTMLSelectElement>('[data-field="connect-from"]')?.value ?? "";
      const to = container.querySelector<HTMLSelectElement>('[data-field="connect-to"]')?.value ?? "";
      const port = (container.querySelector<HTMLSelectElement>('[data-field="connect-port"]')?.value ?? "next") as "next" | "yes" | "no" | "body";
      const model = new WorkflowEditorModel(graph);
      model.connect(from, to, port);
      if (model.validation.errors.some(error => error.startsWith("INVALID_PORT"))) throw new Error(model.validation.errors.join(","));
      this.workflowJson = JSON.stringify(model.graph, null, 2);
      this.labOutput = `EDGE_CONNECTED · ${from}.${port} → ${to}`;
    } catch (error) { this.labOutput = `WORKFLOW_CONNECT_ERROR: ${error instanceof Error ? error.message : String(error)}`; }
    this.render();
  }

  private addWorkflowNode(): void {
    try {
      const graph = JSON.parse(this.workflowJson) as WorkflowGraph;
      const outIndex = graph.nodes.findIndex(node => node.type === "output");
      const id = `step-${graph.nodes.length}`;
      const outId = outIndex >= 0 ? graph.nodes[outIndex].id : "";
      const predecessor = graph.nodes.find(node => "next" in node && node.next === outId);
      if (predecessor && "next" in predecessor) predecessor.next = id;
      graph.nodes.splice(outIndex >= 0 ? outIndex : graph.nodes.length, 0, { id, type: "prompt", template: "{{value}}", next: outId });
      this.workflowJson = JSON.stringify(graph, null, 2);
      this.labOutput = `NODE_ADDED · ${id}`;
    } catch (error) { this.labOutput = `WORKFLOW_EDIT_ERROR: ${error instanceof Error ? error.message : String(error)}`; }
    this.render();
  }

  private deleteWorkflowNode(id: string): void {
    try {
      const model = new WorkflowEditorModel(JSON.parse(this.workflowJson) as WorkflowGraph);
      model.deleteNode(id);
      this.workflowJson = JSON.stringify(model.graph, null, 2);
      this.labOutput = `NODE_DELETED · ${id}`;
    } catch (error) { this.labOutput = `WORKFLOW_EDIT_ERROR: ${error instanceof Error ? error.message : String(error)}`; }
    this.render();
  }

  private exportWorkflow(): void {
    try { this.downloadJson("workflow.json", JSON.parse(this.workflowJson)); this.labOutput = "GRAPH_EXPORTED · workflow.json"; }
    catch (error) { this.labOutput = `WORKFLOW_EXPORT_ERROR: ${error instanceof Error ? error.message : String(error)}`; }
    this.render();
  }

  private async loadWorkflow(): Promise<void> {
    const saved = await this.repository.get("workflow-draft/phase324") as unknown as { graph?: WorkflowGraph } | undefined
      ?? await this.repository.get("workflow-draft/phase323") as unknown as { graph?: WorkflowGraph } | undefined
      ?? await this.repository.get("workflow-draft/phase32") as unknown as { graph?: WorkflowGraph } | undefined;
    if (!saved?.graph) { this.labOutput = "GRAPH_NOT_FOUND"; this.render(); return; }
    this.workflowJson = JSON.stringify(saved.graph, null, 2);
    this.labOutput = "GRAPH_LOADED · 来自 IndexedDB";
    this.render();
  }

  private async saveWorkflow(container: HTMLElement): Promise<void> {
    try {
      const graph = this.parseWorkflow(container);
      const validation = validateWorkflowGraph(graph);
      if (!validation.valid) throw new Error(`WORKFLOW_INVALID:${validation.errors.join(",")}`);
      await this.repository.put("workflow-draft/phase324", { schemaVersion: PHASE324_PRODUCT_VERSION, scenarioId: this.workflowScenarioId, graph } as unknown as LabValue);
      this.labOutput = "GRAPH_SAVED · 当前图已写入 IndexedDB";
    } catch (error) { this.labOutput = `WORKFLOW_SAVE_ERROR: ${error instanceof Error ? error.message : String(error)}`; }
    this.render();
  }

  private importWorkflow(file?: File): void {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => { this.workflowJson = String(reader.result ?? ""); this.labOutput = `GRAPH_IMPORTED · ${file.name}`; this.render(); };
    reader.readAsText(file);
  }

  private validateWorkflow(container: HTMLElement): void {
    try {
      const graph = this.parseWorkflow(container);
      const validation = validateWorkflowGraph(graph);
      this.labOutput = JSON.stringify({ status: validation.valid ? "VALID" : "INVALID", validation, graph }, null, 2);
    } catch (error) { this.labOutput = `WORKFLOW_INVALID: ${error instanceof Error ? error.message : String(error)}`; }
    this.render();
  }

  private async runWorkflow(container: HTMLElement): Promise<void> {
    this.playSound("run", "THINK", "WORKFLOW_RUN");
    try {
      const graph = this.parseWorkflow(container);
      const validation = validateWorkflowGraph(graph);
      if (!validation.valid) throw new Error(`WORKFLOW_INVALID:${validation.errors.join(",")}`);
      const scenario = phase323WorkflowScenario(this.workflowScenarioId);
      const input = { value: "learner-input", ...scenario.input };
      await this.repository.put("workflow-draft/phase324", { schemaVersion: PHASE324_PRODUCT_VERSION, scenarioId: scenario.id, graph } as unknown as LabValue);
      const result = await new WorkflowRuntime(new ToolRegistry(), this.repository).runDurable("phase32-workflow", graph, input);
      this.lastWorkflowResult = result;
      this.labOutput = JSON.stringify({ mode: "LOCAL_DETERMINISTIC_SIMULATION", scenarioId: scenario.id, scenarioTitle: scenario.title, expectedTrace: scenario.expectedTrace, expectedOutput: scenario.expectedOutput, result }, null, 2);
    } catch (error) { this.playSound("failure", "FAILURE", "WORKFLOW_FAILURE"); this.labOutput = `WORKFLOW_ERROR: ${error instanceof Error ? error.message : String(error)}`; }
    if (!this.labOutput.startsWith("WORKFLOW_ERROR")) this.playSound("success", "SUCCESS", "WORKFLOW_SUCCESS");
    this.render();
  }

  private async resumeWorkflow(): Promise<void> {
    try {
      this.lastWorkflowResult = await new WorkflowRuntime(new ToolRegistry(), this.repository).resumeDurable("phase32-workflow", { approval: { type: "approved", toolId: "write_artifact" } });
      this.labOutput = JSON.stringify(this.lastWorkflowResult, null, 2);
      this.playSound(this.lastWorkflowResult.status === "completed" ? "success" : "run", this.lastWorkflowResult.status === "completed" ? "SUCCESS" : "THINK", "WORKFLOW_RESUME");
    } catch (error) { this.playSound("failure", "FAILURE", "WORKFLOW_RESUME_FAILURE"); this.labOutput = `WORKFLOW_RESUME_ERROR: ${error instanceof Error ? error.message : String(error)}`; }
    this.render();
  }

  private async runSkill(container: HTMLElement): Promise<void> {
    this.playSound("run", "THINK", "SKILL_RUN");
    const raw = container.querySelector<HTMLTextAreaElement>('[data-field="skill-text"]')!.value;
    this.labOutput = JSON.stringify(await runSkillPlayground(raw, "核对本地简报来源", { source: "fixture" }), null, 2);
    this.render();
  }

  private async exportSkill(container: HTMLElement): Promise<void> {
    const raw = container.querySelector<HTMLTextAreaElement>('[data-field="skill-text"]')!.value;
    const bundle = { raw, result: validateSkill(parseSkill(raw)), exportedAt: "LOCAL_ONLY" };
    this.downloadJson("SKILL-bundle.json", bundle);
    this.labOutput = JSON.stringify(bundle, null, 2);
  }

  private async runMcp(container: HTMLElement): Promise<void> {
    this.playSound("run", "THINK", "MCP_RUN");
    try { const { runMcpLab } = await import("../../../packages/learning-runtime/src/mcp-lab"); this.labOutput = JSON.stringify(await runMcpLab(container.querySelector<HTMLInputElement>('[data-field="mcp-value"]')!.value), null, 2); } catch (error) { this.playSound("failure", "FAILURE", "MCP_FAILURE"); this.labOutput = `MCP_ERROR: ${error instanceof Error ? error.message : String(error)}`; }
    if (!this.labOutput.startsWith("MCP_ERROR")) this.playSound("success", "SUCCESS", "MCP_SUCCESS");
    this.render();
  }

  private async buildContext(container: HTMLElement): Promise<void> {
    this.playSound("run", "THINK", "CONTEXT_BUILD");
    const context = new ContextBuilder().add("system", "system", container.querySelector<HTMLTextAreaElement>('[data-field="context-system"]')!.value).add("user", "user", container.querySelector<HTMLTextAreaElement>('[data-field="context-user"]')!.value).add("memory", "memory-1", container.querySelector<HTMLTextAreaElement>('[data-field="context-memory"]')!.value, { confirmed: false });
    try {
      this.labOutput = JSON.stringify(await context.build(), null, 2);
      this.playSound("success", "SUCCESS", "CONTEXT_READY");
    } catch (error) {
      this.playSound("failure", "FAILURE", "CONTEXT_FAILURE");
      this.labOutput = `CONTEXT_ERROR: ${error instanceof Error ? error.message : String(error)}`;
    }
    this.render();
  }

  private async writeMemory(container: HTMLElement): Promise<void> {
    this.playSound("run", "THINK", "MEMORY_WRITE");
    const scope = container.querySelector<HTMLSelectElement>('[data-field="memory-scope"]')!.value as "session" | "task" | "project";
    const key = container.querySelector<HTMLInputElement>('[data-field="memory-key"]')!.value;
    const value = container.querySelector<HTMLInputElement>('[data-field="memory-value"]')!.value;
    const confirmed = container.querySelector<HTMLInputElement>('[data-field="memory-confirmed"]')!.checked;
    await this.memory.remember(scope, key, value, { source: "user", confirmed });
    this.playSound("success", "SUCCESS", "MEMORY_SAVED");
    this.labOutput = JSON.stringify({ status: "SAVED", scope, key, confirmed }, null, 2);
    this.render();
  }

  private async readMemory(container: HTMLElement): Promise<void> {
    this.playSound("run", "THINK", "MEMORY_READ");
    const scope = container.querySelector<HTMLSelectElement>('[data-field="memory-scope"]')!.value as "session" | "task" | "project";
    const key = container.querySelector<HTMLInputElement>('[data-field="memory-key"]')!.value;
    this.labOutput = JSON.stringify(await this.memory.recall(scope, key) ?? { status: "NOT_FOUND" }, null, 2);
    this.playSound("success", "SUCCESS", "MEMORY_READ_READY");
    this.render();
  }

  private async deleteMemory(container: HTMLElement): Promise<void> {
    this.playSound("run", "THINK", "MEMORY_DELETE");
    const scope = container.querySelector<HTMLSelectElement>('[data-field="memory-scope"]')!.value as "session" | "task" | "project";
    const key = container.querySelector<HTMLInputElement>('[data-field="memory-key"]')!.value;
    await this.memory.forget(scope, key);
    this.playSound("success", "SUCCESS", "MEMORY_DELETED");
    this.labOutput = JSON.stringify({ status: "DELETED", scope, key }, null, 2);
    this.render();
  }

  private async runHarness(): Promise<void> {
    const runtime = new HarnessRuntime(this.repository);
    const result = await runtime.run("phase32-harness", [
      { stepId: "context", run: input => ({ ...(typeof input === "object" && input ? input : {}), context: "built" }) as LabValue },
      { stepId: "tool", run: input => ({ ...(typeof input === "object" && input ? input : {}), tool: "read_fixture" }) as LabValue },
      { stepId: "eval", run: input => ({ ...(typeof input === "object" && input ? input : {}), eval: "pass" }) as LabValue },
    ], {}, { interruptAfter: 1 });
    this.harnessCheckpoint = result.checkpoint;
    this.labOutput = JSON.stringify(result, null, 2);
    this.render();
  }

  private async resumeHarness(): Promise<void> {
    try {
      const result = await new HarnessRuntime(this.repository).resume("phase32-harness", [
        { stepId: "context", run: input => input },
        { stepId: "tool", run: input => ({ ...(typeof input === "object" && input ? input : {}), tool: "read_fixture" }) as LabValue },
        { stepId: "eval", run: input => ({ ...(typeof input === "object" && input ? input : {}), eval: "pass" }) as LabValue },
      ]);
      this.labOutput = JSON.stringify(result, null, 2);
    } catch (error) { this.labOutput = `HARNESS_RESUME_ERROR: ${error instanceof Error ? error.message : String(error)}`; }
    this.render();
  }

  private readEvalDataset(container: HTMLElement): void {
    const cases: Array<Record<string, unknown>> = [];
    container.querySelectorAll<HTMLElement>("[data-eval-case]").forEach(card => {
      const field = (name: string) => card.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[data-eval-field="${name}"]`)?.value ?? "";
      let input: unknown = {};
      let expected: unknown = {};
      let jsonSchema: unknown = undefined;
      try { input = JSON.parse(field("input")); } catch { input = {}; }
      try { expected = JSON.parse(field("expected")); } catch { expected = {}; }
      try { jsonSchema = field("jsonSchema").trim() ? JSON.parse(field("jsonSchema")) : undefined; } catch { jsonSchema = undefined; }
      cases.push({
        caseId: field("caseId"), input, expected, jsonSchema,
        requiredFields: field("requiredFields").split(",").map(item => item.trim()).filter(Boolean),
        semanticRule: field("semanticRule").trim(),
        expectedToolCalls: field("expectedToolCalls").split(",").map(item => item.trim()).filter(Boolean),
        expectedToolSequence: field("expectedToolSequence").split(",").map(item => item.trim()).filter(Boolean),
        permissionRequired: field("permissionRequired").split(",").map(item => item.trim()).filter(Boolean),
        artifactNames: field("artifactNames").split(",").map(item => item.trim()).filter(Boolean),
      });
    });
    if (cases.length) this.evalDataset = cases;
  }

  private async runEval(singleIndex?: number): Promise<void> {
    const selected = singleIndex === undefined ? this.evalDataset : [this.evalDataset[singleIndex]].filter(Boolean);
    const reports: unknown[] = [];
    for (const item of selected) {
      const input = (item.input && typeof item.input === "object" ? item.input : {}) as Record<string, unknown>;
      const values = Array.isArray(input.values) ? input.values.map(Number).filter(Number.isFinite) : undefined;
      const query = typeof input.query === "string" ? input.query : undefined;
      const task = typeof input.task === "string" ? input.task : values ? "计算总和" : "搜索资料";
      const run = await new AgentRuntime(new ToolRegistry()).run({ allowedTools: values ? ["calculate"] : ["search_fixture"], maxSteps: 3 }, values ? { values, task } : { query: query ?? "lantern", task });
      const expected = item.expected as LabValue;
      const expectedToolCalls = Array.isArray(item.expectedToolCalls) ? item.expectedToolCalls.map(String).filter(Boolean) : [];
      const expectedToolSequence = Array.isArray(item.expectedToolSequence) ? item.expectedToolSequence.map(String).filter(Boolean) : expectedToolCalls;
      const trajectoryToolIds = expectedToolSequence.length
        ? [...expectedToolSequence, ...expectedToolCalls.filter(toolId => !expectedToolSequence.includes(toolId))]
        : expectedToolCalls;
      const trajectory = trajectoryToolIds.map(toolId => ({ type: "tool_call" as const, toolId }));
      const requiredFields = Array.isArray(item.requiredFields) ? item.requiredFields.map(String).filter(Boolean) : [];
      const permissionRequired = Array.isArray(item.permissionRequired) ? item.permissionRequired.map(String).filter(Boolean) : [];
      const artifactNames = Array.isArray(item.artifactNames) ? item.artifactNames.map(String).filter(Boolean) : [];
      const report = new EvaluationEngine().evaluateDetailed({
        caseId: String(item.caseId ?? "case"), expectedOutput: expected, requiredFields,
        semanticRule: output => evaluateSemanticRule(item.semanticRule, output),
        permissionRequired, artifactNames, trajectory,
        jsonSchema: isRecord(item.jsonSchema) ? item.jsonSchema as EvaluationJsonSchema : undefined,
      }, run);
      reports.push({ ...report, actualOutput: run.output, expectedOutput: expected, trace: run.trace, repairSuggestion: report.failureReasons.length ? "查看失败字段，修改 Case 或 Runtime 后重新运行回归集。" : "保持此 Case 作为回归保护。" });
    }
    const allPassed = reports.length > 0 && reports.every(report => (report as { score?: number }).score === 1);
    this.lastEvalReport = { allPassed, cases: reports };
    this.labOutput = JSON.stringify({ status: allPassed ? "PASS" : "FAIL", regression: singleIndex === undefined, cases: reports }, null, 2);
    this.render();
  }

  private projects(): string {
    return ([
      ["work-brief", "工作资料整理 Agent", "goal / sources / output schema"],
      ["python-cleaning", "Python 数据清洗工具", "main.py / input.csv / stdout"],
      ["local-agent", "工具型知识助手 Agent", "config / permissions / eval"],
    ] as const).map(([id, title, description]) => {
      const draft = this.projectDrafts[id];
      const run = this.projectRuns[id];
      const scenario = phase323ProjectScenario(id);
      const verification = draft.independentVerification;
      const files = run ? Object.keys(run.result.files) : [];
      const acceptance = !run
        ? "尚未执行 · 先完成一次基线运行"
        : run.result.status !== "COMPLETED"
          ? `REPAIR_REQUIRED · ${run.result.failureCode ?? "运行未通过"} · ${run.result.diagnosis ?? "查看运行记录后修复"}`
          : verification?.status === "PASSED"
            ? `INDEPENDENT_VERIFIED · Artifact ${run.result.artifactHash ?? "待生成"}${run.result.provider ? " · LOCAL_DETERMINISTIC_SIMULATION" : ""}`
            : verification?.status === "FAILED"
              ? `INDEPENDENT_REPAIR_REQUIRED · ${verification.failureCode ?? "独立输入未通过"}`
              : "BASELINE_VALIDATED · 还没有用新输入独立验证，不能导出";
      const challenge = draft.independentChallenge ?? {};
      const challengeFields = id === "work-brief"
        ? `<label>独立挑战目标（换一个真实场景）<input data-project-challenge-field="goal" placeholder="例如：整理本周社群反馈" value="${esc(String(challenge.goal ?? ""))}"></label><label>独立挑战资料（必须换路径和内容）<textarea data-project-challenge-field="sources" placeholder='例如：[{
  "path":"my-notes.md",
  "content":"- 本周完成用户访谈。\\n- 风险：还有一项反馈待确认。"
}]'>${esc(JSON.stringify(challenge.sources ?? [], null, 2))}</textarea></label><p class="small">只填写你自己的资料；系统不会预填独立挑战答案。输出字段沿用已验证契约。</p>`
        : id === "python-cleaning"
          ? `<label>独立挑战 CSV（换一组订单数据）<textarea data-project-challenge-field="inputCsv" placeholder="order_id,amount\\nD-001,8.50\\nD-002,invalid\\nD-001,9.00">${esc(String(challenge.inputCsv ?? ""))}</textarea></label><p class="small">保留列名 order_id,amount，自己准备至少两行新数据；系统会用独立参考结果检查清洗、警告和汇总。</p>`
          : `<label>独立挑战主题（换一个主题）<input data-project-challenge-field="topic" placeholder="例如：课程反馈" value="${esc(String(challenge.topic ?? ""))}"></label><label>独立挑战任务（写清楚要提取什么）<input data-project-challenge-field="task" placeholder="例如：从本地资料提取问题和优先级" value="${esc(String(challenge.task ?? ""))}"></label><p class="small">工具权限沿用已验证配置；你需要自己提出新的主题和任务，系统会重新执行 Agent、Workflow、审批和评估。</p>`;
      const exportDisabled = verification?.status === "PASSED" ? "" : "disabled";
      return `<article class="project-card" data-project-id="${id}"><div class="section-heading"><h3>${title}</h3><span class="status-pill" data-project-status="${id}">${draft.status}</span></div><p>${description}</p><section class="phase323-project-contract" data-testid="phase323-project-contract"><div class="section-heading"><div><span class="eyebrow">${esc(scenario.title)}</span><strong>真实作品契约</strong></div><span class="offline-badge"><span></span>本地可验证</span></div><p><b>输入：</b>${esc(scenario.input)}</p><p><b>操作：</b>${esc(scenario.operation)}</p><p><b>输出：</b>${esc(scenario.output)}</p><p><b>验收：</b>${esc(scenario.acceptance)}</p><p><b>独立迁移：</b>${esc(scenario.independent)}</p></section>${id === "work-brief" ? `<label>目标<input data-project-field="goal" value="${esc(String(draft.config.goal ?? ""))}"></label><label>资料（表单 JSON，可增删改路径和内容）<textarea data-project-field="sources">${esc(JSON.stringify(draft.inputs.sources ?? [], null, 2))}</textarea></label><label>输出字段<input data-project-field="outputSchema" value="${esc(Array.isArray(draft.config.outputSchema) ? draft.config.outputSchema.join(",") : "")}"></label><label>约束<input data-project-field="constraints" value="${esc(Array.isArray(draft.config.constraints) ? draft.config.constraints.join(",") : "")}"></label><label>格式<select data-project-field="format"><option value="brief" ${draft.config.format === "brief" ? "selected" : ""}>brief</option><option value="table" ${draft.config.format === "table" ? "selected" : ""}>table</option></select></label>` : id === "python-cleaning" ? `<label>CSV 输入<textarea data-project-field="inputCsv">${esc(String(draft.inputs.inputCsv ?? ""))}</textarea></label><label>Python 源码<textarea data-project-field="source">${esc(String(draft.config.source ?? ""))}</textarea></label>` : `<label>主题<input data-project-field="topic" value="${esc(String(draft.config.topic ?? ""))}"></label><label>任务<input data-project-field="task" value="${esc(String(draft.inputs.task ?? ""))}"></label><label>允许工具<input data-project-field="allowedTools" value="${esc(Array.isArray(draft.config.allowedTools) ? draft.config.allowedTools.join(",") : "")}"></label>`}<section class="project-independent" data-testid="project-independent-${id}"><div class="section-heading"><strong>第二次：独立验收</strong><span class="small">${verification?.status === "PASSED" ? "PASSED" : "需要新输入"}</span></div><p class="small">先完成基线运行，再用一组没有出现在训练输入里的新材料运行。只有第二次真实结果通过，作品才允许导出。</p>${challengeFields}</section><div class="actions"><button type="button" data-action="run-project" data-project-id="${id}" ${this.projectRunning ? "disabled" : ""}>执行基线草稿</button><button type="button" class="secondary" data-action="independent-project" data-project-id="${id}" ${this.projectRunning || !run || run.result.status !== "COMPLETED" ? "disabled" : ""}>运行独立验收</button><button type="button" class="secondary" data-action="export-project" data-project-id="${id}" ${exportDisabled}>导出 Bundle</button><label class="file-button">选择 Bundle 导入<input type="file" accept="application/json,.json" data-action="import-project-file" data-project-id="${id}"></label></div><p class="project-acceptance" data-testid="project-acceptance-${id}">${esc(acceptance)}</p>${files.length ? `<label>文件预览<select data-project-field="previewFile" data-project-file="${id}">${files.map(file => `<option value="${esc(file)}">${esc(file)}</option>`).join("")}</select></label><button type="button" class="ghost" data-action="download-project-file" data-project-id="${id}">下载选中文件</button>` : ""}<p class="small">${this.projectImported.has(id) ? "IMPORT_VERIFIED · 文件 Hash 与 Bundle Hash 已验证" : `已保存 ${draft.updatedAt ?? "尚未保存"}`}</p></article>`;
    }).join("");
  }

  private readProjectDraft(projectId: ProjectId): ProjectDraft {
    const card = this.root.querySelector<HTMLElement>(`[data-project-id="${projectId}"]`);
    const draft = structuredClone(this.projectDrafts[projectId]);
    const value = (field: string) => card?.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[data-project-field="${field}"]`)?.value ?? "";
    const challengeValue = (field: string) => card?.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[data-project-challenge-field="${field}"]`)?.value ?? "";
    if (projectId === "work-brief") {
      draft.config.goal = value("goal");
      draft.config.outputSchema = value("outputSchema").split(",").map(item => item.trim()).filter(Boolean);
      draft.config.constraints = value("constraints").split(",").map(item => item.trim()).filter(Boolean);
      draft.config.format = value("format") === "table" ? "table" : "brief";
      try { draft.inputs.sources = JSON.parse(value("sources")) as LabValue; } catch { draft.inputs.sources = []; }
    }
    if (projectId === "python-cleaning") { draft.inputs.inputCsv = value("inputCsv"); draft.config.source = value("source"); }
    if (projectId === "local-agent") { draft.config.topic = value("topic"); draft.inputs.task = value("task"); draft.config.allowedTools = value("allowedTools").split(",").map(item => item.trim()).filter(Boolean); }
    const challenge = structuredClone(draft.independentChallenge ?? {});
    if (projectId === "work-brief") {
      challenge.goal = challengeValue("goal");
      try { challenge.sources = JSON.parse(challengeValue("sources")) as LabValue; } catch { challenge.sources = []; }
    }
    if (projectId === "python-cleaning") challenge.inputCsv = challengeValue("inputCsv");
    if (projectId === "local-agent") { challenge.topic = challengeValue("topic"); challenge.task = challengeValue("task"); }
    draft.independentChallenge = challenge;
    return draft;
  }

  private async persistProjectDraft(projectId: ProjectId): Promise<void> {
    try {
      const previous = this.projectDrafts[projectId];
      const draft = this.readProjectDraft(projectId);
      const previousBaseline = JSON.stringify({ config: previous.config, inputs: previous.inputs });
      const nextBaseline = JSON.stringify({ config: draft.config, inputs: draft.inputs });
      const previousChallenge = JSON.stringify(previous.independentChallenge ?? {});
      const nextChallenge = JSON.stringify(draft.independentChallenge ?? {});
      if ((previousBaseline !== nextBaseline || previousChallenge !== nextChallenge) && previous.independentVerification?.status === "PASSED") {
        draft.independentVerification = { status: "PENDING", challengeId: previous.independentVerification.challengeId };
        delete this.projectIndependentRuns[projectId];
      }
      draft.updatedAt = new Date().toISOString();
      this.projectDrafts[projectId] = draft;
      const current = this.projectRuns[projectId];
      const independent = this.projectIndependentRuns[projectId];
      const bundle = this.projectBundles[projectId];
      await saveProjectWorkspace(this.repository, { projectId, draft, ...(current ? { run: current } : {}), ...(independent ? { independentRun: independent } : {}), ...(bundle ? { bundle: JSON.parse(bundle) } : {}) });
    } catch {
      // Invalid JSON in an editable field remains visible to the learner and is diagnosed on run.
    }
  }

  private async recordProjectResult(projectId: ProjectId, run: ProjectWorkspaceRun, kind: "project" | "project-independent" = "project"): Promise<void> {
    const resultId = `project:${projectId}:${kind}:${run.result.artifactHash ?? run.draft.updatedAt}`;
    const save = await this.save.get();
    if (!save.attempts.some(item => isRecord(item) && item.attemptId === resultId)) {
      save.attempts.push({ attemptId: resultId, unitId: `project:${projectId}`, runId: resultId, kind: kind === "project" ? "project-run" : "project-independent-run", state: run.result.status });
      save.evidence.push({ unitId: `project:${projectId}`, runId: resultId, kind, valid: run.result.status === "COMPLETED", independent: kind === "project-independent", artifactRunId: resultId });
      if (run.result.artifactHash) save.artifacts.push({ projectId, artifactHash: run.result.artifactHash, acceptance: run.result.status === "COMPLETED" });
      await this.persistCanonicalSave(save);
    }
  }

  private async runProject(projectId: ProjectId): Promise<void> {
    if (this.projectRunning) return;
    this.playSound("run", "THINK", `PROJECT_${projectId.toUpperCase()}_RUN`);
    this.projectRunning = true;
    const draft = this.readProjectDraft(projectId);
    draft.independentVerification = { status: "PENDING", challengeId: draft.independentVerification?.challengeId ?? `${projectId}-independent` };
    delete this.projectIndependentRuns[projectId];
    draft.updatedAt = new Date().toISOString();
    this.projectDrafts[projectId] = draft;
    await saveProjectWorkspace(this.repository, { projectId, draft, ...(this.projectRuns[projectId] ? { run: this.projectRuns[projectId] } : {}) });
    this.projectOutput = `RUNNING · ${projectId} · DRAFT`;
    this.render();
    try {
      const runtime = projectId === "python-cleaning" ? new PythonRuntime({ mode: "PYODIDE", workerFactory: createBrowserPyodideWorker, defaultTimeoutMs: 30_000 }) : undefined;
      const run = await runProjectDraft(draft, runtime);
      run.draft.updatedAt = new Date().toISOString();
      const storedFiles = run.result.status === "COMPLETED" && run.result.artifactHash
        ? await this.artifacts.collectFiles(`project/${projectId}/${run.result.artifactHash}`, { ...run.result.files })
        : undefined;
      await saveProjectWorkspace(this.repository, { projectId, draft: run.draft, run });
      await this.recordProjectResult(projectId, run);
      this.projectDrafts[projectId] = run.draft;
      this.projectRuns[projectId] = run;
      this.projectOutput = JSON.stringify({ projectId, status: run.draft.status, failureCode: run.result.failureCode, diagnosis: run.result.diagnosis, projectRevision: run.result.projectRevision, projectConfigHash: run.result.projectConfigHash, inputFixtureHash: run.result.inputFixtureHash, workflowRunId: run.result.workflowRunId, evalRunId: run.result.evalRunId, approvalReceiptId: run.result.approvalReceiptId, python: run.result.python ? { status: run.result.python.status, stdout: run.result.python.stdout, stderr: run.result.python.stderr, trace: run.result.python.trace } : undefined, artifactHash: run.result.artifactHash, files: Object.keys(run.result.files), storedBundleHash: storedFiles?.bundleHash, provider: run.result.provider ? "LOCAL_DETERMINISTIC_SIMULATION" : undefined }, null, 2);
    } catch (error) { this.playSound("failure", "FAILURE", `PROJECT_${projectId.toUpperCase()}_FAILURE`); this.projectOutput = `PROJECT_ERROR: ${error instanceof Error ? error.message : String(error)}`; }
    if (!this.projectOutput.startsWith("PROJECT_ERROR")) this.playSound(this.projectRuns[projectId]?.result.status === "COMPLETED" ? "success" : "failure", this.projectRuns[projectId]?.result.status === "COMPLETED" ? "SUCCESS" : "FAILURE", `PROJECT_${projectId.toUpperCase()}_RESULT`);
    this.projectRunning = false;
    this.render();
  }

  private async runIndependentProject(projectId: ProjectId): Promise<void> {
    if (this.projectRunning) return;
    const baseline = this.projectRuns[projectId];
    if (!baseline || baseline.result.status !== "COMPLETED" || baseline.draft.status !== "VALIDATED") {
      this.projectOutput = "INDEPENDENT_REQUIRES_BASELINE · 先运行并修复基线草稿";
      this.render();
      return;
    }
    const draft = this.readProjectDraft(projectId);
    const challenge = draft.independentChallenge ?? {};
    const challengeDraft = structuredClone(draft);
    challengeDraft.status = "DRAFT";
    challengeDraft.lastFailureCode = undefined;
    challengeDraft.lastArtifactHash = undefined;
    challengeDraft.independentVerification = { status: "PENDING", challengeId: draft.independentVerification?.challengeId ?? `${projectId}-independent` };
    if (projectId === "work-brief") {
      const sources = Array.isArray(challenge.sources) ? challenge.sources : [];
      if (!String(challenge.goal ?? "").trim() || sources.length === 0 || sources.some(item => !isRecord(item) || typeof item.path !== "string" || !item.path.trim() || typeof item.content !== "string" || !item.content.trim())) {
        this.projectOutput = "INDEPENDENT_INPUT_REQUIRED · 请填写新的目标和至少一份带路径、内容的资料";
        this.render();
        return;
      }
      if (JSON.stringify({ goal: challenge.goal, sources }) === JSON.stringify({ goal: draft.config.goal, sources: draft.inputs.sources })) {
        this.projectOutput = "INDEPENDENT_INPUT_REQUIRED · 独立验收必须改变目标或资料，不能重复基线输入";
        this.render();
        return;
      }
      challengeDraft.config.goal = String(challenge.goal);
      challengeDraft.inputs.sources = sources;
    }
    if (projectId === "python-cleaning") {
      if (!String(challenge.inputCsv ?? "").trim()) {
        this.projectOutput = "INDEPENDENT_INPUT_REQUIRED · 请填写一组新的 CSV 数据";
        this.render();
        return;
      }
      if (String(challenge.inputCsv) === String(draft.inputs.inputCsv ?? "")) {
        this.projectOutput = "INDEPENDENT_INPUT_REQUIRED · 独立验收必须换一组 CSV 数据，不能重复基线输入";
        this.render();
        return;
      }
      challengeDraft.inputs.inputCsv = String(challenge.inputCsv);
    }
    if (projectId === "local-agent") {
      if (!String(challenge.topic ?? "").trim() || !String(challenge.task ?? "").trim()) {
        this.projectOutput = "INDEPENDENT_INPUT_REQUIRED · 请填写新的主题和任务";
        this.render();
        return;
      }
      if (String(challenge.topic) === String(draft.config.topic ?? "") && String(challenge.task) === String(draft.inputs.task ?? "")) {
        this.projectOutput = "INDEPENDENT_INPUT_REQUIRED · 独立验收必须换主题或任务，不能重复基线输入";
        this.render();
        return;
      }
      challengeDraft.config.topic = String(challenge.topic);
      challengeDraft.inputs.task = String(challenge.task);
    }
    this.projectRunning = true;
    this.projectOutput = `RUNNING · ${projectId} · INDEPENDENT_CHALLENGE`;
    this.render();
    try {
      const runtime = projectId === "python-cleaning" ? new PythonRuntime({ mode: "PYODIDE", workerFactory: createBrowserPyodideWorker, defaultTimeoutMs: 30_000 }) : undefined;
      const verified = await verifyProjectDraftIndependently(baseline, challengeDraft, runtime);
      this.projectDrafts[projectId] = verified.baseline.draft;
      this.projectRuns[projectId] = verified.baseline;
      this.projectIndependentRuns[projectId] = verified.independent;
      await saveProjectWorkspace(this.repository, { projectId, draft: verified.baseline.draft, run: verified.baseline, independentRun: verified.independent });
      await this.recordProjectResult(projectId, verified.independent, "project-independent");
      this.projectOutput = JSON.stringify({ projectId, status: "INDEPENDENT_VERIFICATION", independentVerification: verified.verification, independentRun: { status: verified.independent.result.status, failureCode: verified.independent.result.failureCode, diagnosis: verified.independent.result.diagnosis, projectRevision: verified.independent.result.projectRevision, inputFixtureHash: verified.independent.result.inputFixtureHash, artifactHash: verified.independent.result.artifactHash, files: Object.keys(verified.independent.result.files), provider: verified.independent.result.provider ? "LOCAL_DETERMINISTIC_SIMULATION" : undefined } }, null, 2);
    } catch (error) {
      this.projectOutput = `INDEPENDENT_PROJECT_ERROR: ${error instanceof Error ? error.message : String(error)}`;
    }
    this.projectRunning = false;
    this.render();
  }

  private async exportProject(projectId: ProjectId): Promise<void> {
    const run = this.projectRuns[projectId];
    if (!run) { this.projectOutput = "EXPORT_REQUIRES_RUN"; this.render(); return; }
    try {
      if (!this.projectIndependentRuns[projectId] && this.projectBundles[projectId] && run.draft.independentVerification?.status === "PASSED") {
        const importedBundle = JSON.parse(this.projectBundles[projectId]) as ProjectExportBundle;
        this.projectOutput = JSON.stringify({ status: "EXPORTED", projectId, bundleHash: importedBundle.bundleHash, independentVerification: importedBundle.independentVerification, files: Object.keys(importedBundle.files), source: "PERSISTED_VERIFIED_BUNDLE" }, null, 2);
        this.downloadJson(`${projectId}-project-bundle.json`, importedBundle);
        this.render();
        return;
      }
      const bundle = await exportProjectBundle(run, this.projectIndependentRuns[projectId]);
      this.projectBundles[projectId] = JSON.stringify(bundle);
      this.projectOutput = JSON.stringify({ status: "EXPORTED", projectId, bundleHash: bundle.bundleHash, independentVerification: bundle.independentVerification, files: Object.keys(bundle.files) }, null, 2);
      await saveProjectWorkspace(this.repository, { projectId, draft: run.draft, run, ...(this.projectIndependentRuns[projectId] ? { independentRun: this.projectIndependentRuns[projectId] } : {}), bundle });
      this.downloadJson(`${projectId}-project-bundle.json`, bundle);
    } catch (error) { this.projectOutput = `EXPORT_ERROR: ${error instanceof Error ? error.message : String(error)}`; }
    this.render();
  }

  private async importProject(projectId: ProjectId, file?: File): Promise<void> {
    try {
      const bundle = this.projectBundles[projectId];
      if (!file && !bundle) throw new Error("PROJECT_FILE_REQUIRED");
      const raw = file ? await file.text() : bundle!;
      const importedBundle = JSON.parse(raw) as ProjectExportBundle;
      const imported = await importProjectBundle(raw);
      if (imported.draft.projectId !== projectId) throw new Error("PROJECT_ID_MISMATCH");
      this.projectBundles[projectId] = raw;
      this.projectDrafts[projectId] = imported.draft;
      this.projectRuns[projectId] = imported;
      this.projectImported.add(projectId);
      const stored = await this.artifacts.collectFiles(`reimport/${projectId}/${imported.result.artifactHash ?? "unknown"}`, { ...imported.result.files });
      this.projectOutput = JSON.stringify({ status: "REIMPORTED", projectId, artifactHash: imported.result.artifactHash, storedBundleHash: stored.bundleHash, files: Object.keys(imported.result.files) }, null, 2);
      await saveProjectWorkspace(this.repository, { projectId, draft: imported.draft, run: imported, bundle: importedBundle });
    } catch (error) { this.projectOutput = `IMPORT_ERROR: ${error instanceof Error ? error.message : String(error)}`; }
    this.render();
  }

  private selectWorkshopTask(taskId: string): void {
    const task = phase310WorkshopTask(taskId);
    this.workshopTaskId = task.id;
    if (task.runtime !== "WORK_BRIEF" && task.lab) {
      this.lab = task.lab;
      this.navigate("labs");
      this.render();
      return;
    }
    const next = structuredClone(this.workshopDraft);
    next.config.goal = task.id === "weekly-report"
      ? "整理本周项目进展、风险和下一步，生成工作周报"
      : "整理会议记录、项目进展和每周更新，生成工作简报与待办清单";
    this.workshopDraft = next;
    this.workshopMessage = `TASK_SELECTED · ${task.title} · 先查看资料，再运行。`;
    void this.persistWorkshopState();
    this.render();
  }

  private readWorkshopDraft(): ProjectDraft {
    const draft = structuredClone(this.workshopDraft);
    const goal = this.root.querySelector<HTMLInputElement>('[data-workshop-field="goal"]')?.value.trim() ?? String(draft.config.goal ?? "");
    const outputSchema = this.root.querySelector<HTMLInputElement>('[data-workshop-field="outputSchema"]')?.value ?? "summary,facts,unknowns,next_steps";
    const constraints = this.root.querySelector<HTMLTextAreaElement>('[data-workshop-field="constraints"]')?.value ?? "只使用资料事实；未知项必须标记；保留来源";
    const format = this.root.querySelector<HTMLSelectElement>('[data-workshop-field="format"]')?.value === "table" ? "table" : "brief";
    const selectedPaths = Array.from(this.root.querySelectorAll<HTMLInputElement>('[data-workshop-source]:checked')).map(input => input.value);
    const sources = WORK_BRIEF_SOURCES.filter(source => selectedPaths.includes(source.path)).map(source => ({ ...source }));
    draft.config.goal = goal;
    draft.config.outputSchema = outputSchema.split(",").map(item => item.trim()).filter(Boolean);
    draft.config.constraints = constraints.split(/[;；\n]/u).map(item => item.trim()).filter(Boolean);
    draft.config.format = format;
    draft.inputs.sources = sources;
    draft.updatedAt = new Date().toISOString();
    return draft;
  }

  private async runWorkshopTask(): Promise<void> {
    const task = phase310WorkshopTask(this.workshopTaskId);
    if (task.runtime !== "WORK_BRIEF") {
      if (task.lab) this.lab = task.lab;
      this.navigate("labs");
      this.render();
      return;
    }
    const draft = this.readWorkshopDraft();
    this.playSound("run", "THINK", "DAILY_WORKSHOP_RUN");
    const sources = Array.isArray(draft.inputs.sources) ? draft.inputs.sources : [];
    if (!String(draft.config.goal ?? "").trim() || sources.length === 0) {
      this.workshopMessage = "INPUT_REQUIRED · 请填写目标并至少选择一份资料；系统不会替你猜输入。";
      this.workshopDraft = draft;
      await this.persistWorkshopState();
      this.render();
      return;
    }
    this.workshopRunning = true;
    this.workshopMessage = "RUNNING · 正在验证路径、构建 Context、生成结构化文件…";
    this.workshopDraft = draft;
    this.render();
    try {
      const run = await runProjectDraft(draft);
      this.workshopPreviousRun = this.workshopRun ? structuredClone(this.workshopRun) : undefined;
      this.workshopRun = run;
      this.workshopDraft = run.draft;
      this.projectDrafts["work-brief"] = structuredClone(run.draft);
      this.projectRuns["work-brief"] = structuredClone(run);
      if (run.result.status === "COMPLETED" && run.result.artifactHash) {
        this.playSound("success", "SUCCESS", "DAILY_WORKSHOP_SUCCESS");
        const stored = await this.artifacts.collectFiles(`workshop/phase310/${run.result.artifactHash}`, { ...run.result.files });
        this.workshopMessage = `COMPLETED · 已生成 ${Object.keys(run.result.files).length} 个文件 · Bundle ${stored.bundleHash}`;
      } else {
        this.playSound("failure", "FAILURE", "DAILY_WORKSHOP_FAILURE");
        this.workshopMessage = `REPAIR_REQUIRED · ${run.result.failureCode ?? "RUN_FAILED"} · ${run.result.diagnosis ?? "查看运行解剖仪后做最小修改"}`;
      }
      this.workshopCompletedStepIds = [...new Set([...this.workshopCompletedStepIds, "open-sources", "set-goal", "choose-output", "run", ...(run.result.status === "COMPLETED" ? ["inspect"] : [])])];
      await saveProjectWorkspace(this.repository, { projectId: "work-brief", draft: run.draft, run });
      await this.recordProjectResult("work-brief", run);
      this.projectOutput = JSON.stringify({ source: "DAILY_WORKSHOP", taskId: task.id, status: run.result.status, failureCode: run.result.failureCode, diagnosis: run.result.diagnosis, artifactHash: run.result.artifactHash, files: Object.keys(run.result.files), provider: run.result.provider ? "LOCAL_DETERMINISTIC_SIMULATION" : undefined }, null, 2);
      await this.persistWorkshopState();
    } catch (error) {
      this.workshopMessage = `WORKSHOP_ERROR · ${error instanceof Error ? error.message : String(error)}`;
      await this.persistWorkshopState();
    }
    this.workshopRunning = false;
    this.render();
  }

  private exportWorkshopConfig(): void {
    if (!this.workshopRun) {
      this.workshopMessage = "EXPORT_REQUIRES_RUN · 先运行一次真实任务";
      this.render();
      return;
    }
    const payload = {
      schemaVersion: "phase324-workshop-config-v1",
      productVersion: PHASE324_PRODUCT_VERSION,
      taskId: this.workshopTaskId,
      draft: this.workshopRun.draft,
      runtimeBoundary: "LOCAL_DETERMINISTIC_TEACHING_SIMULATION",
      exportedAt: new Date().toISOString(),
    };
    this.downloadJson("daily-workshop-config.json", payload);
    this.workshopCompletedStepIds = [...new Set([...this.workshopCompletedStepIds, ...(this.workshopPreviousRun ? ["change", "compare"] : []), "export"])];
    this.workshopMessage = "CONFIG_EXPORTED · daily-workshop-config.json · 可在后续任务中继续修改";
    void this.persistWorkshopState();
    this.render();
  }

  private relatedLabForUnit(unitId: string): LabId {
    if (unitId === "m3_http_api") return "api";
    if (unitId.startsWith("m3_")) return "python";
    if (unitId === "m4_memory_rag") return "retrieval";
    if (unitId.startsWith("m4_") || unitId === "m6_guardrail_approval") return "agent";
    if (unitId === "m5_workflow" || unitId === "m6_runtime_ops") return "workflow";
    if (unitId === "m6_eval_trace") return "evals";
    return "course";
  }

  private settings(): string {
    const desktop = this.desktopInfo ? `<section class="desktop-settings" data-testid="desktop-settings"><strong>桌面应用数据</strong><p class="small">当前数据目录：${esc(this.desktopInfo.userData)}</p><div class="actions"><button type="button" class="secondary" data-action="desktop-choose-project">选择项目文件夹</button><button type="button" class="ghost" data-action="desktop-open-project" ${this.selectedProjectDirectory ? "" : "disabled"}>打开已选择文件夹</button><button type="button" class="ghost" data-action="desktop-open-backups">打开备份目录</button></div><p class="small" data-testid="desktop-project-path">${esc(this.selectedProjectDirectory?.path ?? "尚未选择项目文件夹")}</p><p class="small" data-testid="desktop-backup-status">自动备份：已启用 · ${this.desktopBackupCount} 个本地备份 · ${esc(this.desktopInfo.backupDirectory)}</p></section>` : "";
    return `${desktop}<div class="settings-grid"><p data-testid="save-version">存档版本：phase3-prototype-save-v1 · product=${PHASE324_PRODUCT_VERSION} · previous=${PHASE322_PRODUCT_VERSION} · curriculum=${PHASE304_CURRICULUM_VERSION} · product-backup-v1</p><p data-testid="last-saved">最后保存：${esc(String(this.progressSnapshot ? "已连接本地存储" : "尚未保存"))}</p><label class="setting-toggle"><input type="checkbox" data-action="toggle-reduced-motion" ${this.reducedMotion ? "checked" : ""}>减少动画（保留角色和反馈，不阻塞操作）</label>${this.renderAudioSettings()}<div class="actions"><button type="button" data-action="export-backup">导出学习存档</button><label class="file-button">选择学习存档<input type="file" accept="application/json,.json" data-action="import-backup-file"></label><button type="button" class="ghost" data-action="verify-backup">验证备份</button><button type="button" class="secondary" data-action="restore-backup">恢复（需确认）</button></div><textarea data-field="backup-text" placeholder="选择或粘贴备份 JSON">${esc(this.backupRaw)}</textarea><p data-testid="backup-status" class="status-line">${esc(this.backupMessage || "备份包含 Profile、Progress、Evidence、Artifacts、Memory、Project Draft、Workflow Checkpoint、今日任务、Settings、Audio 和 3.2.4 小白行动卡")}</p><p class="small">恢复流程：当前备份 → 校验 → 预览 → 用户确认 → 导入 → Read Back → Hash 验证。课程升级只新增体验字段，不覆盖已有作品和备份。</p></div>`;
  }

  private async advancePrologue(delta: number): Promise<void> {
    this.prologueIndex = Math.min(Math.max(this.prologueIndex + delta, 0), PHASE303_FIRST_STAGE_FLOW.length - 1);
    const save = await this.save.get();
    save.settings.prologueIndex = this.prologueIndex;
    await this.persistCanonicalSave(save);
    this.render();
  }

  private async setReducedMotion(enabled: boolean): Promise<void> {
    this.reducedMotion = enabled;
    const save = await this.save.get();
    save.settings.reducedMotion = enabled;
    await this.persistCanonicalSave(save);
    this.render();
  }

  private openFirstStageRoute(route: string): void {
    if (route === "labs-python") this.lab = "python";
    else if (route === "labs-agent") this.lab = "agent";
    const destination: NavId = route === "labs-python" || route === "labs-agent" ? "labs" : this.isNav(route) ? route : "task";
    this.navigate(destination);
    this.render();
  }

  private renderPrologue(): string {
    if (this.onboarding.step === "DONE") return "";
    const current = PHASE303_FIRST_STAGE_FLOW[this.prologueIndex] ?? PHASE303_FIRST_STAGE_FLOW[0];
    const route = current.route ? `<button type="button" class="secondary" data-action="first-stage-open" data-route="${esc(current.route)}">${esc(current.routeLabel ?? "打开练习")}</button>` : "";
    return `<section class="prologue-route" data-testid="prologue-route" data-first-stage-step="${esc(current.id)}"><div class="section-heading"><div><span class="eyebrow">第一次学习 · ${this.prologueIndex + 1}/${PHASE303_FIRST_STAGE_FLOW.length}</span><h2>${esc(current.title)}</h2></div><span class="status-pill">今天只做一个动作</span></div><p data-testid="first-stage-plain-language"><strong>先知道：</strong>${esc(current.plainLanguage)}</p><section class="beginner-action-card" data-testid="first-stage-action"><span class="eyebrow">现在请做</span><h3>${esc(current.oneAction)}</h3><p><strong>完成后你会看到：</strong>${esc(current.expectedResult)}</p></section><p data-testid="first-stage-observed-result" class="small">下一步：${esc(current.nextStep)}</p><div class="actions">${route}<button type="button" class="ghost" data-action="prologue-prev" ${this.prologueIndex === 0 ? "disabled" : ""}>上一步</button><button type="button" data-action="prologue-next" ${this.prologueIndex === PHASE303_FIRST_STAGE_FLOW.length - 1 ? "disabled" : ""}>${this.prologueIndex === PHASE303_FIRST_STAGE_FLOW.length - 1 ? "完成序章" : "下一步"}</button></div></section>`;
  }

  private async readBackupFile(file?: File): Promise<void> {
    if (!file) return;
    this.backupRaw = await file.text();
    this.backupMessage = `BACKUP_LOADED · ${file.name} · 等待验证或恢复确认`;
    this.render();
  }

  private async chooseDesktopBackup(): Promise<void> {
    const result = await window.agentVillageDesktop?.files.chooseFile({ title: "导入学习存档", filters: [{ name: "Agent 新手村存档", extensions: ["json"] }] });
    if (!result || result.canceled || !result.token) return;
    const selected = await window.agentVillageDesktop?.files.readSelectedFile(result.token);
    if (selected) { this.backupRaw = selected.content; this.backupMessage = `BACKUP_LOADED · ${selected.path} · 等待验证或恢复确认`; this.render(); }
  }

  private async chooseProjectDirectory(): Promise<void> {
    const result = await window.agentVillageDesktop?.files.chooseDirectory({ title: "选择项目文件夹" });
    if (!result || result.canceled || !result.path || !result.token) return;
    this.selectedProjectDirectory = { path: result.path, token: result.token };
    this.render();
  }

  private async openSelectedProjectDirectory(): Promise<void> {
    if (!this.selectedProjectDirectory) return;
    try { await window.agentVillageDesktop?.files.openSelectedDirectory(this.selectedProjectDirectory.token); }
    catch (error) { this.backupMessage = `OPEN_PROJECT_ERROR · ${error instanceof Error ? error.message : String(error)}`; this.render(); }
  }

  private async openDesktopBackupDirectory(): Promise<void> {
    try {
      const result = await window.agentVillageDesktop?.backups.openDirectory();
      if (result) this.backupMessage = `BACKUP_DIRECTORY_OPENED · ${result.path}`;
    } catch (error) {
      this.backupMessage = `OPEN_BACKUP_DIRECTORY_ERROR · ${error instanceof Error ? error.message : String(error)}`;
    }
    this.render();
  }

  private async createProductBackup(): Promise<string> {
    const payload = {
      schemaVersion: "phase32-product-backup-v1",
      save: JSON.parse(await this.save.exportBackup()),
      repository: JSON.parse(await this.repository.exportBackup()),
    };
    return JSON.stringify({ ...payload, hash: await sha256Json(payload) }, null, 2);
  }

  private async decodeProductBackup(raw: string): Promise<{ save: string; repository: string; hash: string }> {
    const parsed = JSON.parse(raw) as { schemaVersion?: string; save?: unknown; repository?: unknown; hash?: string };
    if (parsed.schemaVersion !== "phase32-product-backup-v1" || !parsed.save || !parsed.repository || !parsed.hash) throw new Error("PRODUCT_BACKUP_SCHEMA_INVALID");
    const payload = { schemaVersion: parsed.schemaVersion, save: parsed.save, repository: parsed.repository };
    if (await sha256Json(payload) !== parsed.hash) throw new Error("PRODUCT_BACKUP_HASH_MISMATCH");
    const saveRaw = JSON.stringify(parsed.save);
    const repositoryRaw = JSON.stringify(parsed.repository);
    if (!(await this.save.verifyBackup(saveRaw))) throw new Error("SAVE_BACKUP_INVALID");
    if (!(await this.repository.verifyIntegrity(repositoryRaw))) throw new Error("REPOSITORY_BACKUP_INVALID");
    return { save: saveRaw, repository: repositoryRaw, hash: parsed.hash };
  }

  private async exportProductBackup(): Promise<void> {
    try {
      const raw = await this.createProductBackup();
      this.backupRaw = raw;
      this.backupMessage = "BACKUP_EXPORTED · SHA256 已写入文件内容";
      this.downloadText("agent-village-learning-backup.json", raw, "application/json");
    } catch (error) { this.backupMessage = `BACKUP_EXPORT_ERROR · ${error instanceof Error ? error.message : String(error)}`; }
    this.render();
  }

  private async verifyProductBackup(): Promise<void> {
    try {
      const decoded = await this.decodeProductBackup(this.backupRaw.trim());
      this.backupMessage = `BACKUP_VERIFIED · ${decoded.hash}`;
    } catch (error) { this.backupMessage = `BACKUP_INVALID · ${error instanceof Error ? error.message : String(error)}`; }
    this.render();
  }

  private async importProductBackup(file?: File): Promise<void> {
    if (file) { await this.readBackupFile(file); return; }
    try {
      const decoded = await this.decodeProductBackup(this.backupRaw.trim());
      if (typeof window !== "undefined" && !window.confirm("已验证备份。恢复会替换当前本地学习状态，是否继续？")) {
        this.backupMessage = "RESTORE_CANCELLED";
        this.render();
        return;
      }
      const current = await this.repository.exportBackup();
      const currentSave = await this.save.exportBackup();
      await this.repository.put(`backup/pre-restore/${Date.now()}`, current);
      try {
        await this.repository.importBackup(decoded.repository);
        await this.save.importBackup(decoded.save);
      } catch (restoreError) {
        // Repository and SaveRepository are separate local stores. If the
        // second import fails, compensate by restoring both pre-restore
        // snapshots before surfacing the failure.
        await this.repository.importBackup(current);
        await this.save.importBackup(currentSave);
        throw restoreError;
      }
      this.progressSnapshot = await this.progress.snapshot();
      await this.reloadProjectWorkspaces();
      await this.writeDesktopAutoBackup();
      this.backupMessage = `RESTORED_AND_VERIFIED · ${decoded.hash} · 自动备份已更新`;
    } catch (error) { this.backupMessage = `RESTORE_FAILED · ${error instanceof Error ? error.message : String(error)}`; }
    this.render();
  }

  private async validateGraduation(): Promise<void> {
    const requiredUnitIds = PHASE32_STATUS_MATRIX.filter(row => row.track === "PLAYABLE_AND_VALIDATED").map(row => row.unitId);
    const completedUnitIds = requiredUnitIds.filter(unitId => ["COMPLETED", "MASTERED"].includes(this.progressSnapshot.states[unitId]));
    const projectRuns = Object.values(this.projectRuns).filter((run): run is ProjectWorkspaceRun => Boolean(run));
    const artifactFiles = projectRuns.flatMap(run => Object.keys(run.result.files));
    const approvalEvidence = Boolean(this.agentState?.trace.some(event => event.type === "approved") || this.lastWorkflowResult?.trace.some(event => event.type === "approved"));
    const independentProjectsVerified = projectRuns.length === 3 && projectRuns.every(run => run.draft.independentVerification?.status === "PASSED" && Boolean(run.draft.independentVerification.artifactHash));
    const artifactHashVerified = independentProjectsVerified && projectRuns.every(run => run.draft.status === "VALIDATED" && Boolean(run.result.artifactHash) && Object.hasOwn(run.result.files, "artifact-manifest.json"));
    const evidence: GraduationEvidence = {
      requiredUnitIds, completedUnitIds,
      qualityControlPassed: Boolean(this.lastEvalReport?.allPassed),
      projectRequirementsPassed: this.progressSnapshot.states.m7_capstone_brief === "COMPLETED" || this.progressSnapshot.states.m7_capstone_brief === "MASTERED",
      projectBuilt: projectRuns.every(run => run.draft.status === "VALIDATED") && projectRuns.length === 3 && independentProjectsVerified,
      agentExecuted: this.agentState?.status === "completed" || projectRuns.some(run => run.result.agent?.status === "completed"),
      workflowExecuted: this.lastWorkflowResult?.status === "completed",
      evalsPassed: Boolean(this.lastEvalReport?.allPassed),
      approvalEvidence,
      artifactFiles,
      artifactHashVerified,
      projectImported: this.projectImported.size === 3,
      independentUatPassed: this.progressSnapshot.states.m7_capstone_uat === "MASTERED",
    };
    const integrated = this.projectRuns["local-agent"]?.result;
    let candidate: GraduationCandidate | undefined;
    if (integrated) {
      let artifactBundleHash = "";
      try {
        const manifest = JSON.parse(integrated.files["artifact-manifest.json"] ?? "") as { bundleHash?: string };
        artifactBundleHash = manifest.bundleHash ?? "";
      } catch { artifactBundleHash = ""; }
      candidate = {
        graduationCandidateId: `graduation-${integrated.projectRevision ?? "missing"}`,
        projectId: "local-agent",
        projectRevision: integrated.projectRevision ?? "",
        projectConfigHash: integrated.projectConfigHash ?? "",
        inputFixtureHash: integrated.inputFixtureHash ?? "",
        agentRunId: integrated.agentRunId ?? "",
        workflowRunId: integrated.workflowRunId ?? "",
        evalRunId: integrated.evalRunId ?? "",
        approvalReceiptId: integrated.approvalReceiptId ?? "",
        artifactBundleHash,
        importVerificationId: integrated.importVerificationId ?? "",
        capstoneChallengeId: `capstone-acceptance-${integrated.projectRevision ?? "missing"}`,
        acceptanceType: "CAPSTONE_ACCEPTANCE",
      };
    }
    const result = this.graduation.validate(evidence);
    if (!result.valid) {
      this.graduationMessage = `GRADUATION_NOT_READY · ${result.failures.join(", ")}`;
      this.render();
      return;
    }
    try {
      if (!candidate) throw new Error("GRADUATION_CANDIDATE_MISSING");
      const candidateResult = await this.graduation.validateCandidate(candidate, this.repository);
      if (!candidateResult.valid) throw new Error(`GRADUATION_CANDIDATE_INVALID:${candidateResult.failures.join(",")}`);
      const evidenceHash = await sha256Json(evidence);
      await this.artifacts.collect("graduation-phase32", { name: "graduation-evidence.json", value: { ...evidence, evidenceHash } });
      await this.progress.recordEvent({ id: "phase32-graduation", unitId: "m7_capstone_uat", kind: "graduation", evidence: { valid: true, runId: "graduation-phase32", taskId: "phase32-graduation", independent: true, challengeId: candidate.capstoneChallengeId, candidateHash: evidenceHash, artifactRunId: "graduation-phase32", graduation: evidence, candidate } });
      this.progressSnapshot = await this.progress.snapshot();
      this.graduationMessage = "GRADUATED · 独立毕业证据已验证并幂等保存";
    } catch (error) { this.graduationMessage = `GRADUATION_ERROR · ${error instanceof Error ? error.message : String(error)}`; }
    this.render();
  }

  private downloadJson(filename: string, value: unknown): void {
    this.downloadText(filename, JSON.stringify(value, null, 2), "application/json");
  }

  private downloadText(filename: string, content: string, type: string): void {
    if (typeof document === "undefined") return;
    if (window.agentVillageDesktop) {
      void window.agentVillageDesktop.files.saveText({ title: "保存 Agent 新手村作品", suggestedName: filename, content, filters: [{ name: type === "application/json" ? "JSON 文件" : "文本文件", extensions: [filename.split(".").pop() || "txt"] }] });
      return;
    }
    const blob = new Blob([content], { type });
    const anchor = document.createElement("a");
    anchor.href = URL.createObjectURL(blob);
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(anchor.href);
  }
}

const phase310StyleRules = `
.daily-workshop{margin:0 0 1rem;padding:1rem;border:1px solid rgba(127,208,192,.48);border-radius:18px 4px 18px 4px;background:linear-gradient(145deg,rgba(19,54,61,.94),rgba(10,27,39,.96));box-shadow:0 14px 32px rgba(2,9,17,.2)}
.daily-workshop__hero{display:flex;justify-content:space-between;gap:1rem;align-items:flex-start}.daily-workshop__hero h2{margin:.25rem 0;color:var(--paper);font-family:Georgia,serif}.daily-workshop__hero p{max-width:68ch;color:#c1d2cf;line-height:1.5}.daily-workshop__why,.first-success-contract,.workshop-editor,.workshop-result,.workshop-compare,.runtime-anatomy,.workbench-landing{margin-top:.8rem;border:1px solid rgba(242,227,197,.16);border-radius:12px 3px 12px 3px;padding:.8rem;background:rgba(6,18,28,.32)}.daily-workshop__why{border-left:3px solid var(--copper)}.daily-workshop__why strong{color:var(--paper)}.daily-workshop__why p{margin:.25rem 0;color:#c1d2cf}.daily-workshop__why small{color:var(--mint)}.workshop-task-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.55rem}.workshop-task-card{display:grid;gap:.3rem;text-align:left;min-height:7rem;padding:.7rem;border:1px solid rgba(242,227,197,.16);border-radius:10px 2px 10px 2px;background:rgba(4,15,23,.42);color:var(--paper)}.workshop-task-card span{color:var(--mint);font:700 .62rem ui-monospace,monospace}.workshop-task-card strong{font-family:Georgia,serif}.workshop-task-card small{color:#a9c2bf;line-height:1.35}.workshop-task-card.is-selected{border-color:var(--copper);box-shadow:0 0 0 2px rgba(213,138,74,.14)}.first-success-steps{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.55rem;padding:0;margin:.5rem 0 0;list-style:none}.first-success-step{display:grid;grid-template-columns:1.7rem 1fr;gap:.45rem;padding:.55rem;border:1px solid rgba(242,227,197,.12);border-radius:9px;background:rgba(4,15,23,.35)}.first-success-step>span{display:grid;place-items:center;width:1.7rem;height:1.7rem;border-radius:50%;background:#21495a;color:var(--paper);font-weight:900}.first-success-step.is-complete{border-color:var(--mint)}.first-success-step.is-complete>span{background:#2d806e}.first-success-step strong{font-size:.78rem}.first-success-step p{margin:.2rem 0;color:#c1d2cf;font-size:.72rem;line-height:1.35}.first-success-step small{color:#8ea9a7;font-size:.65rem;line-height:1.35}.workshop-editor__layout{display:grid;grid-template-columns:minmax(260px,.9fr) minmax(0,1.1fr);gap:1rem}.workshop-editor h4,.workshop-result h4{margin:.3rem 0;color:var(--paper)}.workshop-sources{display:grid;gap:.45rem}.workshop-source{border:1px solid rgba(242,227,197,.12);border-radius:8px;background:rgba(4,15,23,.35)}.workshop-source summary{display:flex;justify-content:space-between;gap:.5rem;align-items:center;padding:.5rem;cursor:pointer}.workshop-source label{display:flex;gap:.45rem;align-items:center;color:var(--paper);font-size:.78rem}.workshop-source input{width:auto;margin:0}.workshop-source small{color:var(--mint);font-size:.62rem}.workshop-source pre{margin:.2rem .5rem .5rem;max-height:150px;overflow:auto;white-space:pre-wrap;color:#b9ccc8}.workshop-editor textarea{min-height:100px}.workshop-result__grid,.comparison-grid,.growth-profile__summary{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.7rem}.workshop-result ul{margin:.3rem 0;padding-left:1.1rem}.link-button{border:0!important;background:none!important;color:var(--mint)!important;padding:.1rem!important;text-align:left!important}.workshop-preview{max-height:280px;overflow:auto;white-space:pre-wrap}.workshop-compare{border-color:rgba(217,156,255,.45)}.comparison-grid>div{padding:.65rem;border:1px solid rgba(217,156,255,.22);border-radius:8px;background:rgba(217,156,255,.05)}.comparison-grid p{margin:.25rem 0;color:#c1d2cf;font-size:.78rem;overflow-wrap:anywhere}.runtime-anatomy{border-color:rgba(119,183,255,.45)}.runtime-anatomy__grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.45rem}.runtime-anatomy__step{border:1px solid rgba(119,183,255,.18);border-radius:8px;background:rgba(4,15,23,.4)}.runtime-anatomy__step summary{display:flex;justify-content:space-between;gap:.5rem;padding:.45rem .55rem;cursor:pointer;color:var(--paper);font-size:.78rem}.runtime-anatomy__step summary b{color:var(--mint);font:700 .6rem ui-monospace,monospace}.runtime-anatomy__step pre{margin:.2rem .5rem .5rem;max-height:180px;overflow:auto;white-space:pre-wrap;color:#b9ccc8;font-size:.68rem}.growth-profile{margin-top:1rem;padding:1rem;border:1px solid rgba(127,208,192,.3);border-radius:14px;background:rgba(6,18,28,.25)}.growth-profile__summary{grid-template-columns:repeat(3,minmax(0,1fr));margin:.7rem 0}.growth-profile__summary>div{display:grid;gap:.15rem;padding:.65rem;border-radius:8px;background:rgba(127,208,192,.08)}.growth-profile__summary strong{color:var(--paper);font:1.5rem Georgia,serif}.growth-profile__summary span{color:#a9c2bf;font-size:.72rem}.growth-capability-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.5rem}.growth-capability{display:grid;grid-template-columns:1.7rem 1fr;gap:.45rem;padding:.55rem;border:1px solid rgba(242,227,197,.12);border-radius:8px;background:rgba(4,15,23,.32)}.growth-capability>span{display:grid;place-items:center;width:1.7rem;height:1.7rem;border-radius:50%;background:var(--copper);color:var(--ink);font-weight:900}.growth-capability strong{font-size:.78rem;color:var(--paper)}.growth-capability p{margin:.2rem 0;color:#c1d2cf;font-size:.7rem;line-height:1.35}.growth-capability small{color:var(--mint);font-size:.6rem}.growth-projects{margin-top:.8rem}.growth-projects>div{display:flex;justify-content:space-between;gap:.5rem;padding:.45rem 0;border-top:1px solid rgba(242,227,197,.12);font-size:.78rem}.growth-projects span{color:var(--mint)}.growth-next{padding:.55rem;border-left:3px solid var(--copper);background:rgba(213,138,74,.07);color:#c1d2cf}.workbench-landing__grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.6rem;margin-top:.8rem}.workbench-landing__grid button{display:grid;gap:.3rem;text-align:left;padding:.75rem;border:1px solid rgba(242,227,197,.16);border-radius:9px;background:rgba(4,15,23,.4);color:var(--paper)}.workbench-landing__grid button:hover{border-color:var(--copper)}.workbench-landing__grid small{color:#a9c2bf;line-height:1.35}
@media(max-width:900px){.workshop-task-grid,.first-success-steps,.growth-capability-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.workbench-landing__grid{grid-template-columns:repeat(2,minmax(0,1fr))}.runtime-anatomy__grid{grid-template-columns:repeat(2,minmax(0,1fr))}.workshop-editor__layout{grid-template-columns:1fr}}
@media(max-width:560px){.daily-workshop__hero{display:grid}.workshop-task-grid,.first-success-steps,.growth-capability-grid,.growth-profile__summary,.workshop-result__grid,.comparison-grid,.runtime-anatomy__grid,.workbench-landing__grid{grid-template-columns:1fr}.workshop-source summary{align-items:flex-start;flex-direction:column}}
`;

const phase33StyleRules = `.hero-brand{display:flex;align-items:center;gap:1rem}.brand-mark{width:4rem;height:4rem;flex:0 0 auto}.hero h1{margin:.35rem 0 .55rem}.home-dashboard{border:1px solid #4d6fa8;border-radius:18px;padding:1rem;margin-bottom:1.2rem;background:linear-gradient(135deg,rgba(41,76,126,.72),rgba(28,48,83,.84));box-shadow:0 12px 28px rgba(4,10,24,.2)}.home-dashboard__intro{display:flex;justify-content:space-between;align-items:flex-start;gap:1rem}.home-dashboard__intro h2{margin:.35rem 0}.home-dashboard__intro p{max-width:62ch;color:#d5e0f3}.offline-badge{display:flex;align-items:center;gap:.45rem;white-space:nowrap;color:#9ff0c4;font-size:.82rem;border:1px solid rgba(159,240,196,.45);border-radius:999px;padding:.45rem .7rem}.offline-badge span{width:.55rem;height:.55rem;border-radius:50%;background:#9ff0c4;box-shadow:0 0 0 4px rgba(159,240,196,.12)}.home-dashboard__grid{display:grid;grid-template-columns:repeat(3,1fr);gap:.75rem}.route-card{border:1px solid rgba(155,189,255,.33);border-radius:14px;padding:.85rem;background:rgba(8,16,29,.3);min-height:9.5rem}.route-card__label{color:#9bbdff;font-size:.76rem;letter-spacing:.06em;text-transform:uppercase;margin-bottom:.45rem}.route-card strong{display:block;font-size:1.05rem}.route-card p{color:#b6c7e2;font-size:.86rem;line-height:1.45}.route-card button{margin-top:.25rem}.overall-progress,.world-progress__track{height:.55rem;background:#0b1220;border-radius:999px;overflow:hidden;margin:.65rem 0 .35rem}.overall-progress span,.world-progress__track span{display:block;height:100%;background:linear-gradient(90deg,#9ff0c4,#ffd078);border-radius:inherit}.route-card--progress strong{font-size:1.65rem}.home-dashboard__footer{display:flex;justify-content:space-between;gap:1rem;margin-top:.85rem;color:#aabbd8;font-size:.82rem}.world-map-heading{margin-top:.25rem}.guide-card{display:flex;align-items:center;gap:.85rem;min-width:0;border:1px solid #3c5687;border-radius:16px;padding:.65rem .8rem;background:linear-gradient(135deg,#172744,#14233d)}.guide-avatar{width:4.3rem;height:4.3rem;flex:0 0 auto;border-radius:1.2rem;background:#0b1220;border:1px solid #5f83b8;overflow:hidden}.guide-avatar__art{width:100%;height:100%;display:block}.guide-role{display:inline-block;margin-left:.5rem;color:#ffd078;font-size:.8rem}.guide-card p{margin:.35rem 0;color:#c5d4ea}.guide-card small{color:#9ff0c4}.world-card{display:grid;grid-template-columns:minmax(150px,.7fr) minmax(0,1.3fr);gap:1rem;overflow:hidden}.world-card__visual{display:flex;align-items:center;justify-content:center;min-height:168px;border-radius:13px;background:rgba(8,16,29,.32);border:1px solid rgba(155,189,255,.2)}.world-card__visual svg{width:100%;height:auto;max-height:180px;display:block}.world-card__content{min-width:0}.world-progress{margin:.6rem 0 .8rem}.world-progress__meta{display:flex;justify-content:space-between;gap:.5rem;color:#d5e0f3;font-size:.82rem}.world-progress small{color:#91a8ca}.world-boss{display:grid;gap:.25rem;border-left:3px solid #ffd078;padding:.5rem .7rem;margin-bottom:.75rem;background:rgba(255,208,120,.06);font-size:.82rem}.world-boss span{color:#ffd078;text-transform:uppercase;font-size:.7rem;letter-spacing:.06em}.world-boss strong{font-size:.84rem;font-weight:600;color:#d5e0f3}.world-card--sunrise{border-color:#6c6c99}.world-card--terminal{border-color:#466b92}.world-card--forest{border-color:#4b897c}.world-card--mine{border-color:#8c6649}.world-card--garden{border-color:#529a7b}.world-card--workshop{border-color:#5b7eb4}.world-card--agent{border-color:#806bb4}.world-card--factory{border-color:#4c95a2}.tech-reference-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:.7rem;margin:1rem 0}.tech-card{border:1px solid #3c5687;border-radius:12px;padding:.7rem;background:#172744}.tech-card__header{display:flex;align-items:center;justify-content:space-between;gap:.5rem}.tech-card .status-pill{font-size:.62rem;padding:.2rem .4rem}.tech-card p{color:#c5d4ea;font-size:.8rem;line-height:1.4}.tech-card small{color:#91a8ca;font-size:.72rem}@media(max-width:980px){.home-dashboard__grid,.tech-reference-grid{grid-template-columns:1fr 1fr}.world-card{grid-template-columns:1fr}.world-card__visual{min-height:120px}.home-dashboard__intro{display:grid;grid-template-columns:1fr}}@media(max-width:620px){.hero-brand{align-items:flex-start}.brand-mark{width:3rem;height:3rem}.home-dashboard__grid,.tech-reference-grid{grid-template-columns:1fr}.home-dashboard__footer{display:grid}.offline-badge{white-space:normal}.world-card__visual{min-height:100px}.world-card__visual svg{max-height:120px}}`;

const phase34StyleRules = `.map-section{background:linear-gradient(145deg,rgba(15,32,58,.97),rgba(20,32,55,.92))}.map-overview{position:relative;overflow:hidden;border:1px solid rgba(155,189,255,.32);border-radius:18px;padding:1rem;margin-bottom:1rem;background:radial-gradient(circle at 80% 20%,rgba(114,105,181,.28),transparent 45%),linear-gradient(120deg,#101d35,#172d4b)}.map-overview:after{content:"";position:absolute;inset:auto -10% -55% 15%;height:170px;background:repeating-linear-gradient(135deg,rgba(159,240,196,.08) 0 2px,transparent 2px 18px);transform:rotate(-4deg);pointer-events:none}.map-overview__heading{display:flex;justify-content:space-between;gap:1rem;position:relative;z-index:1}.map-overview__heading h3{margin:.35rem 0}.map-overview__heading p{max-width:66ch;color:#c5d4ea}.map-compass{width:4.2rem;height:4.2rem;display:grid;place-items:center;border:1px solid #6686b9;border-radius:50%;color:#ffd078;position:relative;flex:none}.map-compass i{width:1px;height:2rem;background:#9ff0c4;transform:rotate(35deg);position:absolute}.map-compass span{font-size:.65rem;position:absolute}.map-compass span:first-child{top:.25rem}.map-compass span:last-child{right:.35rem;bottom:.35rem}.map-overview__route{display:flex;align-items:stretch;gap:.35rem;position:relative;z-index:1;overflow:auto;padding:.75rem .1rem .25rem}.map-overview-stop{min-width:8.2rem;display:grid;grid-template-columns:auto 1fr;column-gap:.45rem;align-items:center;border:1px solid #48658e;border-radius:12px;padding:.55rem;background:rgba(8,16,29,.42)}.map-overview-stop__index{grid-row:span 2;width:1.65rem;height:1.65rem;border-radius:50%;display:grid;place-items:center;background:#284574;color:#ffd078;font-weight:900}.map-overview-stop strong{font-size:.78rem;white-space:nowrap}.map-overview-stop small{color:#91a8ca;font-size:.7rem}.map-overview-stop--open{border-color:#ffd078}.map-overview-stop--cleared{border-color:#68d7a2}.map-overview-link{width:1.4rem;min-width:1.4rem;align-self:center;border-top:2px dashed #6686b9}.world-territories{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem}.world-card{position:relative;display:grid;grid-template-columns:minmax(175px,.62fr) minmax(0,1.38fr);gap:1rem;border-radius:18px;padding:.9rem;background:linear-gradient(135deg,rgba(20,35,61,.98),rgba(16,26,45,.98));box-shadow:0 16px 32px rgba(3,9,20,.2)}.world-card--locked{filter:saturate(.55)}.world-card--open{box-shadow:0 18px 38px rgba(39,87,128,.18)}.world-card--cleared{box-shadow:0 0 0 1px rgba(104,215,162,.25),0 18px 38px rgba(39,128,100,.14)}.world-card__visual{position:relative;display:block;overflow:hidden;min-height:205px;padding:.55rem;background:rgba(5,12,24,.28)}.world-card__visual>svg:first-of-type{width:100%;height:auto;max-height:none;display:block}.world-card__scene-label{position:absolute;left:.8rem;right:.8rem;top:.7rem;z-index:2;display:flex;justify-content:space-between;align-items:center;color:#f5f7ff;font-size:.7rem;text-shadow:0 1px 8px #07101d}.world-card__scene-label strong{color:#9ff0c4}.world-card__guide{position:absolute!important;right:-.5rem;bottom:-1.2rem;width:5rem!important;height:5rem!important;filter:drop-shadow(0 5px 5px rgba(0,0,0,.3))}.world-card__guide svg{width:100%;height:100%;display:block}.world-card__header{align-items:flex-start}.world-card__header h3{margin:.25rem 0}.world-card__header p{line-height:1.45}.world-route{position:relative;border:1px solid rgba(102,134,185,.38);border-radius:14px;padding:.65rem .7rem .8rem;background:rgba(7,15,28,.28);overflow:hidden}.world-route__legend{display:flex;align-items:center;gap:.35rem;color:#91a8ca;font-size:.68rem;margin-bottom:.6rem}.world-route__legend-line{display:inline-block;width:1.3rem;border-top:2px solid #9ff0c4}.world-route__legend-line--boss{border-top-color:#ffd078}.world-route__trail{position:absolute;left:7%;right:7%;top:58%;border-top:3px solid rgba(159,240,196,.55);filter:drop-shadow(0 0 5px rgba(159,240,196,.28));pointer-events:none}.world-levels{position:relative;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.55rem;z-index:1}.map-node{min-height:5.1rem;display:flex;align-items:flex-start;gap:.45rem;text-align:left;border-radius:13px;padding:.5rem;background:rgba(27,49,83,.92);border:1px solid #4d6fa8;position:relative;transition:transform .18s ease,box-shadow .18s ease}.map-node:hover:not(:disabled){transform:translateY(-3px);box-shadow:0 8px 18px rgba(5,12,25,.35)}.map-node__orb{width:1.8rem;height:1.8rem;flex:none;display:grid;place-items:center;border-radius:50%;background:#284574;color:#ffd078;border:2px solid #6686b9;font-weight:900}.map-node[data-status=AVAILABLE] .map-node__orb,.map-node[data-status=IN_PROGRESS] .map-node__orb,.map-node[data-status=FAILED] .map-node__orb{background:#315995;border-color:#ffd078}.map-node[data-status=COMPLETED] .map-node__orb,.map-node[data-status=MASTERED] .map-node__orb{background:#2c876c;border-color:#9ff0c4}.map-node--boss .map-node__orb{background:#8a5e42;border-color:#ffd078;box-shadow:0 0 0 4px rgba(255,208,120,.12)}.map-node__number{font-size:.72rem}.map-node__body{min-width:0;display:flex;flex-direction:column;gap:.2rem}.map-node__body strong{font-size:.76rem;line-height:1.2}.map-node__body small{color:#aabbd8;font-size:.65rem;overflow-wrap:anywhere}.world-boss{margin-top:.7rem}.mastery-brief{border-left:3px solid #9ff0c4;padding:.6rem .75rem;background:rgba(159,240,196,.07);line-height:1.55}.readonly-fixture{border:1px dashed #6686b9;border-radius:10px;padding:.55rem}.readonly-fixture pre{margin:.35rem 0;max-height:5rem}.mastery-panel .exercise-renderer{background:rgba(7,15,28,.28)}@media(max-width:1120px){.world-territories{grid-template-columns:1fr}.world-card{grid-template-columns:minmax(190px,.5fr) minmax(0,1.5fr)}}@media(max-width:760px){.map-overview__heading{display:block}.map-compass{position:absolute;right:1rem;top:1rem;width:3.2rem;height:3.2rem}.map-overview__route{margin-right:-.5rem}.world-card{grid-template-columns:1fr}.world-card__visual{min-height:150px}.world-levels{grid-template-columns:repeat(2,minmax(0,1fr))}.world-route__trail{top:63%}}@media(max-width:420px){.world-levels{grid-template-columns:1fr}.world-route__trail{display:none}.map-overview-stop{min-width:7.3rem}.world-card__visual{min-height:125px}}`;

const phase40StyleRules = `
:root{--night:#0d1726;--slate:#172b3e;--paper:#f2e3c5;--ink:#172436;--copper:#d58a4a;--mint:#7fd0c0;--coral:#e77d62;--blue:#75a8d9;--line:rgba(242,227,197,.18);--shadow:0 26px 80px rgba(2,9,17,.38)}
body{background:radial-gradient(circle at 12% 0%,rgba(72,119,139,.34),transparent 34%),linear-gradient(145deg,#08111d,#11263a 52%,#0b1725);font-family:Inter,ui-sans-serif,system-ui,-apple-system,"PingFang SC","Noto Sans CJK SC",sans-serif;letter-spacing:.005em}
body:before{content:"";position:fixed;inset:0;pointer-events:none;opacity:.12;background-image:radial-gradient(rgba(242,227,197,.6) .6px,transparent .6px);background-size:15px 15px;mix-blend-mode:screen}
.app-shell{width:min(1600px,100%);padding:1.2rem clamp(1rem,3vw,3.5rem) 3rem}
.adventure-header{min-height:148px!important;align-items:center!important;padding:1.1rem 1.35rem!important;border:1px solid rgba(242,227,197,.22)!important;border-radius:22px 6px 22px 6px!important;background:linear-gradient(105deg,rgba(9,22,35,.96),rgba(22,51,65,.88) 62%,rgba(47,76,78,.62)),url('/art/worlds/world-01-ai-camp.webp') right center/cover!important;box-shadow:var(--shadow)!important;overflow:hidden;position:relative}
.adventure-header:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(6,14,23,.72),transparent 78%);pointer-events:none}.hero-brand,.hero-state{position:relative;z-index:1}.hero-brand{gap:1rem}.brand-seal{width:3.65rem;height:3.65rem;display:grid;place-items:center;flex:none;color:#172436;background:var(--paper);border:5px solid var(--copper);font-family:Georgia,serif;font-weight:900;letter-spacing:.08em;transform:rotate(-8deg);box-shadow:0 8px 0 rgba(11,24,36,.32)}.hero h1{font-family:Georgia,"Songti SC",serif;font-size:clamp(1.65rem,3vw,3rem);letter-spacing:.01em;margin:.25rem 0 .45rem;text-shadow:0 3px 20px rgba(0,0,0,.3)}.hero p{color:#d9e2df;max-width:52ch}.hero-state{align-items:flex-end;color:var(--mint)!important}.product-nav{position:sticky;top:.6rem;z-index:20;align-items:center;padding:.45rem;margin:.8rem 0 1.1rem;border:1px solid var(--line);border-radius:12px 3px 12px 3px;background:rgba(10,22,34,.82);backdrop-filter:blur(16px);box-shadow:0 12px 30px rgba(3,10,18,.18)}.product-nav button{border-radius:7px 2px 7px 2px;background:transparent;color:#b9c8c9;font-size:.83rem;padding:.62rem .86rem}.product-nav button.active{background:var(--paper);color:var(--ink);box-shadow:inset 0 -3px var(--copper)}.product-nav button.ghost:hover{color:var(--paper);background:rgba(127,208,192,.1)}
.guide-row{gap:.8rem;margin-bottom:1.15rem}.guide-card{min-height:132px!important;border:1px solid rgba(242,227,197,.17)!important;border-radius:15px 4px 15px 4px!important;padding:.65rem 1rem!important;background:linear-gradient(105deg,rgba(27,51,64,.92),rgba(15,30,45,.86))!important;box-shadow:0 12px 26px rgba(3,10,18,.2);position:relative;overflow:hidden}.guide-card:after{content:"";position:absolute;right:0;top:0;width:42%;height:100%;background:linear-gradient(100deg,transparent,rgba(127,208,192,.08));pointer-events:none}.guide-avatar{width:112px!important;height:122px!important;border:0!important;border-radius:0!important;background:transparent!important;overflow:visible!important;position:relative}.character-art{width:100%;height:100%;object-fit:contain;object-position:center bottom;position:relative;z-index:1;filter:drop-shadow(0 12px 9px rgba(0,0,0,.32));transform-origin:bottom center}.character-glow{position:absolute;width:80px;height:38px;bottom:4px;left:16px;border-radius:50%;background:rgba(127,208,192,.22);filter:blur(10px)}.character-card--peipei .character-glow{background:rgba(213,138,74,.25)}.guide-card p{color:#d5dfdc!important}.guide-card small{color:var(--mint)!important}.guide-role{color:var(--paper)!important}.character-art.is-encourage{animation:phase4-breathe 3.2s ease-in-out infinite}.character-card--xiaohei .character-art{animation-delay:-1.2s}.character-card--xiaohei .character-glow{background:rgba(117,168,217,.22)}
.character-stage.has-asset-fallback{display:grid;place-items:center;width:76px!important;height:96px!important;border:1px dashed rgba(242,227,197,.45)!important;background:rgba(213,138,74,.08)!important}.character-stage.has-asset-fallback .character-glow{display:none}.character-stage.has-asset-fallback .fallback-symbol{display:block!important;color:var(--copper);font-size:2rem}.world-card__visual.has-asset-fallback{display:grid;place-items:center;background:linear-gradient(135deg,#1c3947,#0d1e2d)!important}.world-card__visual.has-asset-fallback:after{content:"场景素材待恢复 · 不影响学习数据";position:absolute;inset:auto 1rem 1rem;color:var(--paper);font:700 .72rem ui-monospace,monospace;letter-spacing:.06em}.world-card__guide.has-asset-fallback{display:grid!important;place-items:center;border:1px dashed rgba(242,227,197,.35);background:rgba(213,138,74,.08);border-radius:50%}.world-card__guide.has-asset-fallback:after{content:"伙伴";color:var(--paper);font-size:.65rem}
.scene-hero{display:grid!important;grid-template-columns:minmax(0,1.25fr) minmax(380px,.95fr);min-height:430px;padding:0!important;overflow:hidden;border:1px solid rgba(242,227,197,.22)!important;border-radius:28px 7px 28px 7px!important;background:#142638!important;box-shadow:var(--shadow)!important;position:relative}.scene-hero__art{position:relative;min-height:430px;overflow:hidden}.scene-hero__art img{width:100%;height:100%;object-fit:cover;object-position:center;display:block}.scene-hero__veil{position:absolute;inset:0;background:linear-gradient(90deg,transparent 38%,#142638 100%),linear-gradient(0deg,rgba(7,16,25,.35),transparent 55%)}.scene-hero__coordinates{position:absolute;left:1.2rem;bottom:1.1rem;color:#e9d6ad;font:700 .7rem/1 ui-monospace,monospace;letter-spacing:.16em}.scene-hero__content{display:flex;flex-direction:column;justify-content:center;gap:1.2rem;padding:2rem 2.1rem 1.6rem 0;position:relative;z-index:1}.home-dashboard__intro{display:block!important}.home-dashboard__intro h2{font-family:Georgia,"Songti SC",serif;font-size:clamp(1.8rem,3vw,3.35rem);line-height:1.02;color:var(--paper);max-width:9ch;margin:.45rem 0 .8rem}.home-dashboard__intro p{font-size:1rem;line-height:1.7;color:#d2ddda}.offline-badge{width:max-content;max-width:100%;color:var(--mint)!important;border-color:rgba(127,208,192,.4)!important;border-radius:4px!important;background:rgba(8,22,31,.52)}.scene-hero__actions{display:flex;flex-wrap:wrap;gap:.65rem}.scene-hero__actions button{border-radius:8px 2px 8px 2px;padding:.78rem 1.05rem;background:var(--copper);color:#1a2530;box-shadow:0 5px 0 #8f5229}.scene-hero__actions button.ghost{background:transparent;color:var(--paper);border-color:rgba(242,227,197,.36);box-shadow:none}.home-dashboard__grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.5rem}.route-card{min-height:0!important;padding:.7rem .75rem!important;border:0!important;border-left:2px solid var(--copper)!important;border-radius:0!important;background:rgba(8,20,31,.32)!important}.route-card--progress{border-left-color:var(--mint)!important}.route-card__label{color:#a8c1bf!important;font:700 .68rem/1.2 ui-monospace,monospace;letter-spacing:.12em}.route-card strong{color:var(--paper);font-family:Georgia,serif;font-size:1rem}.route-card--progress strong{font-size:1.75rem;display:inline-block;margin-right:.2rem}.route-card p,.route-card small{color:#aebfbe!important;line-height:1.5}.route-card__unit{color:var(--paper);font-size:.78rem}.overall-progress{height:.32rem!important;border-radius:0!important;background:#0a1722!important}.overall-progress span{background:linear-gradient(90deg,var(--mint),var(--copper))!important;border-radius:0!important}.home-dashboard__footer{font:700 .68rem/1.4 ui-monospace,monospace!important;color:#9eb3b1!important;letter-spacing:.03em}
.map-section,.current-section,.workbench-section,.lab-section,.projects-section,.progress-section,.knowledge-section,.settings-section{background:rgba(12,29,43,.82)!important;border:1px solid rgba(242,227,197,.14)!important;border-radius:24px 6px 24px 6px!important;box-shadow:0 18px 45px rgba(2,9,17,.18)!important;padding:1.25rem!important}.section-heading h2{font-family:Georgia,"Songti SC",serif;color:var(--paper)}.map-section>.section-heading{margin:1.4rem .25rem .75rem}.map-section>.section-heading .small{max-width:30ch;text-align:right}.map-overview{border:1px solid rgba(242,227,197,.2)!important;border-radius:18px 4px 18px 4px!important;background:linear-gradient(110deg,rgba(17,41,53,.95),rgba(20,47,59,.82))!important;padding:1.15rem!important}.map-overview__heading h3{font-family:Georgia,serif;color:var(--paper);font-size:1.45rem}.map-overview__heading p{color:#b7c8c5!important}.map-overview-stop{border-color:rgba(242,227,197,.18)!important;border-radius:8px 2px 8px 2px!important;background:rgba(4,16,25,.42)!important}.map-overview-stop__index{border-radius:4px!important;background:var(--copper)!important;color:var(--ink)!important}.map-stage{border:1px solid rgba(242,227,197,.18);border-radius:21px 5px 21px 5px;background:linear-gradient(145deg,#122b3c,#0e1c2a);overflow:hidden;box-shadow:inset 0 0 0 1px rgba(127,208,192,.05)}.map-stage__toolbar{display:flex;justify-content:space-between;gap:1rem;align-items:center;padding:.8rem 1rem;border-bottom:1px solid var(--line);background:rgba(7,18,29,.55)}.map-stage__toolbar>div:first-child{display:flex;align-items:center;gap:.65rem}.map-stage__toolbar strong{color:var(--paper);font-family:Georgia,serif}.map-stage__hint{color:var(--mint);font:700 .72rem ui-monospace,monospace}.map-stage__actions{display:flex;align-items:center;gap:.35rem}.map-control{border-radius:5px 2px 5px 2px!important;background:rgba(242,227,197,.1)!important;border:1px solid rgba(242,227,197,.2)!important;color:var(--paper)!important;padding:.42rem .62rem!important;font-size:.78rem!important}.map-control:hover{background:rgba(213,138,74,.25)!important}.map-world-jump{display:flex!important;align-items:center;gap:.35rem;margin:0!important;color:#a8c1bf;font-size:.72rem}.map-world-jump select{width:auto!important;min-width:9rem;padding:.42rem!important;margin:0!important;border-radius:4px!important}.map-stage__viewport{max-height:1200px;overflow:hidden;cursor:grab;touch-action:none;background:radial-gradient(circle at 20% 10%,rgba(127,208,192,.11),transparent 30%),repeating-linear-gradient(135deg,rgba(242,227,197,.025) 0 1px,transparent 1px 18px)}.map-stage__viewport.is-dragging{cursor:grabbing}.map-stage__canvas{transform-origin:center top;transition:transform .22s ease;will-change:transform;padding:1rem}.map-stage__instruction{margin:0;padding:.65rem 1rem;color:#8ea9a7;font:600 .68rem ui-monospace,monospace;border-top:1px solid var(--line)}.world-territories{display:block!important}.world-card{grid-template-columns:minmax(300px,.92fr) minmax(0,1.08fr)!important;min-height:320px;margin-bottom:1rem;border-radius:19px 5px 19px 5px!important;padding:0!important;overflow:hidden;background:linear-gradient(120deg,rgba(17,35,48,.98),rgba(11,23,35,.96))!important;border:1px solid rgba(242,227,197,.16)!important;box-shadow:0 18px 36px rgba(2,8,16,.26)!important}.world-card--open{border-color:rgba(213,138,74,.55)!important}.world-card--cleared{border-color:rgba(127,208,192,.55)!important}.world-card__visual{min-height:320px!important;border:0!important;border-radius:0!important;padding:0!important;background:#0b1722!important}.world-card__scene-art{width:100%;height:100%;display:block;object-fit:cover;object-position:center}.world-card__scene-vignette{position:absolute;inset:0;background:linear-gradient(90deg,rgba(4,15,23,.02),rgba(4,15,23,.28)),linear-gradient(0deg,rgba(4,15,23,.58),transparent 42%)}.world-card__scene-label{top:1rem!important;left:1rem!important;right:1rem!important;font:700 .7rem ui-monospace,monospace!important;letter-spacing:.06em}.world-card__terrain-stamp{position:absolute;left:1rem;bottom:.9rem;color:rgba(242,227,197,.82);font:700 .65rem ui-monospace,monospace;letter-spacing:.14em;text-transform:uppercase}.world-card__content{padding:1.05rem 1.15rem 1.1rem!important}.world-card__header{position:relative;min-height:80px}.world-card__header h3{font-family:Georgia,serif;color:var(--paper);font-size:1.45rem}.world-card__header p{color:#bdd0cc!important}.world-card__narrative{color:var(--mint)!important;font-size:.82rem}.world-card__guide{right:.2rem!important;bottom:-.9rem!important;width:7rem!important;height:7rem!important;z-index:2}.world-card__guide img{width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 8px 7px rgba(0,0,0,.4))}.world-progress{border-top:1px solid var(--line);padding-top:.75rem}.world-progress__track{border-radius:0!important;background:#0a1722!important}.world-progress__track span{border-radius:0!important;background:linear-gradient(90deg,var(--mint),var(--copper))!important}.world-route{border:1px solid rgba(242,227,197,.14)!important;border-radius:10px 2px 10px 2px!important;background:rgba(4,14,22,.42)!important}.world-route__legend{font-family:ui-monospace,monospace}.map-node{min-height:4.7rem!important;border-radius:8px 2px 8px 2px!important;background:rgba(28,53,67,.85)!important;border-color:rgba(242,227,197,.2)!important}.map-node__orb{border-radius:4px!important;background:#21495a!important;color:var(--paper)!important;border-color:var(--blue)!important}.map-node--boss .map-node__orb{background:var(--copper)!important;color:var(--ink)!important;border-color:var(--paper)!important}.map-node__body strong{color:var(--paper)}.world-boss{border-left-color:var(--copper)!important;background:rgba(213,138,74,.08)!important}.world-boss span{color:var(--copper)!important}
.lesson-renderer>section,.lesson-renderer>details,.exercise-renderer,.workbench-main,.project-card,.panel,.mastery-panel{border-color:rgba(24,43,60,.24)!important;border-radius:14px 3px 14px 3px!important;background:var(--paper)!important;color:var(--ink)!important;box-shadow:0 10px 24px rgba(2,9,17,.18)}.lesson-renderer>section p,.lesson-renderer>details p,.exercise-renderer p,.exercise-renderer li{color:#35495a}.lesson-renderer .eyebrow,.exercise-renderer__header .small{color:#a86236}.lesson-renderer>details summary{color:#8f5229;font-weight:800}.workbench-layout{grid-template-columns:minmax(0,1.25fr) minmax(300px,.75fr)!important}.workbench-main textarea,.exercise-renderer textarea,.lab-section textarea{min-height:180px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;line-height:1.6}.panel pre,.lab-section pre,.projects-section>pre{background:#0a1722!important;color:#d7e7e1!important;border:1px solid rgba(127,208,192,.15);border-radius:8px!important}.lab-section .section-heading h2,.projects-section .section-heading h2,.knowledge-section h2,.progress-section h2{font-family:Georgia,serif}.status-pill,.xp-badge{border-radius:4px 2px 4px 2px!important;background:var(--copper)!important;color:var(--ink)!important}.status-line{color:var(--mint)!important}.lab-nav{border-bottom:1px solid var(--line);padding-bottom:.7rem}.lab-nav button{border-radius:6px 2px 6px 2px!important}.lab-nav button.active{background:var(--paper)!important;color:var(--ink)!important}.lab-nav button.ghost{color:#b7c8c5!important;border-color:rgba(242,227,197,.2)!important}.button,button{border-radius:7px 2px 7px 2px}.primary-view[hidden]{display:none!important}
@keyframes phase4-breathe{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(-3px) rotate(-1deg)}}
@media(max-width:1120px){.scene-hero{grid-template-columns:1fr 1fr}.scene-hero__content{padding:1.4rem}.world-card{grid-template-columns:minmax(260px,.8fr) minmax(0,1.2fr)!important}.home-dashboard__grid{grid-template-columns:repeat(3,1fr)}}
@media(max-width:820px){.app-shell{padding:1rem 1rem 5.5rem}.adventure-header{min-height:170px!important}.hero-state{align-items:flex-start!important}.scene-hero{display:block!important}.scene-hero__art{height:280px;min-height:280px}.scene-hero__veil{background:linear-gradient(0deg,#142638 0%,transparent 75%)}.scene-hero__content{margin-top:-2rem;padding:1.3rem;position:relative}.scene-hero__content .home-dashboard__intro h2{max-width:14ch}.map-stage__toolbar{align-items:flex-start;flex-direction:column}.map-stage__actions{width:100%;flex-wrap:wrap}.world-card{grid-template-columns:1fr!important}.world-card__visual{min-height:240px!important}.world-card__guide{width:6rem!important;height:6rem!important}.workbench-layout{grid-template-columns:1fr!important}.product-nav{position:fixed;left:.6rem;right:.6rem;bottom:.55rem;top:auto;margin:0;justify-content:space-around;padding:.35rem;z-index:50}.product-nav button{font-size:.7rem;padding:.55rem .4rem}.product-nav button:nth-child(3),.product-nav button:nth-child(5){display:none}.guide-row{grid-template-columns:1fr 1fr}.guide-card{min-height:118px!important}.guide-avatar{width:84px!important;height:108px!important}.map-stage__viewport{max-height:none}.map-stage__canvas{padding:.55rem}.world-card__content{padding:.9rem!important}}
@media(max-width:520px){.app-shell{padding-left:.7rem;padding-right:.7rem}.adventure-header{padding:.85rem!important;border-radius:16px 4px 16px 4px!important}.brand-seal{width:2.8rem;height:2.8rem;border-width:3px;font-size:.78rem}.hero h1{font-size:1.6rem}.hero p{font-size:.82rem}.hero-state{font-size:.66rem}.guide-row{grid-template-columns:1fr}.guide-card{min-height:108px!important}.guide-avatar{width:76px!important;height:98px!important}.scene-hero__art{height:220px;min-height:220px}.scene-hero__content{padding:.95rem}.home-dashboard__intro h2{font-size:2rem!important}.home-dashboard__grid{grid-template-columns:1fr!important}.route-card{padding:.65rem 0!important}.map-overview{padding:.85rem!important}.map-overview__route{margin-right:-.85rem;padding-right:.85rem}.map-stage__toolbar>div:first-child{width:100%;justify-content:space-between}.map-world-jump{width:100%}.map-world-jump select{flex:1}.world-card__visual{min-height:185px!important}.world-levels{grid-template-columns:1fr!important}.map-node{min-height:4.1rem!important}.map-stage__instruction{font-size:.62rem}.lesson-actions{display:grid;grid-template-columns:1fr}.lesson-actions button{width:100%}}
@media(prefers-reduced-motion:reduce){*,*:before,*:after{animation-duration:.01ms!important;animation-iteration-count:1!important;scroll-behavior:auto!important;transition-duration:.01ms!important}}
`;

const phase401StyleRules = `
.continuous-map{position:relative;overflow:hidden;margin:0 0 1rem;border:1px solid rgba(242,227,197,.2);border-radius:18px 5px 18px 5px;background:radial-gradient(circle at 18% 18%,rgba(127,208,192,.16),transparent 27%),radial-gradient(circle at 84% 70%,rgba(213,138,74,.14),transparent 30%),linear-gradient(145deg,#122c3b,#0b1a29);box-shadow:inset 0 0 50px rgba(3,12,21,.38)}
.continuous-map:before{content:"";position:absolute;inset:0;background-image:linear-gradient(rgba(242,227,197,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(242,227,197,.035) 1px,transparent 1px);background-size:7% 12%;mask-image:linear-gradient(180deg,rgba(0,0,0,.95),transparent 92%);pointer-events:none}.continuous-map__legend{position:relative;z-index:4;display:flex;align-items:center;gap:.5rem;padding:.8rem 1rem;color:#b9ccc8;font:700 .68rem ui-monospace,monospace;letter-spacing:.04em}.continuous-map__legend i{width:2.5rem;border-top:2px solid var(--mint);filter:drop-shadow(0 0 5px rgba(127,208,192,.6))}.continuous-map__canvas{position:relative;min-height:760px;margin:.2rem .7rem .8rem;border-radius:14px;overflow:hidden;background:radial-gradient(circle at 20% 24%,rgba(117,168,217,.16),transparent 17%),radial-gradient(circle at 74% 22%,rgba(213,138,74,.12),transparent 15%),linear-gradient(135deg,rgba(8,20,31,.2),rgba(25,55,64,.18))}.continuous-map__canvas:after{content:"";position:absolute;inset:2% 2% 5%;border:1px dashed rgba(242,227,197,.13);border-radius:38% 20% 40% 18%;pointer-events:none}.continuous-map__path{position:absolute;inset:0;width:100%;height:100%;z-index:1;pointer-events:none}.continuous-map__path path{fill:none;stroke:rgba(127,208,192,.7);stroke-width:1.05;stroke-dasharray:1.8 1.2;vector-effect:non-scaling-stroke;filter:drop-shadow(0 0 5px rgba(127,208,192,.42));animation:phase401-route 9s linear infinite}.continuous-map__path--mobile{display:none}.world-map-pin{position:absolute;z-index:3;left:calc(var(--map-x) * 1%);top:calc(var(--map-y) * 1%);transform:translate(-50%,-50%);display:grid;grid-template-columns:2.1rem 1fr;grid-template-rows:auto auto;column-gap:.45rem;width:min(18%,185px);min-height:44px;padding:.35rem;text-align:left;border:1px solid rgba(242,227,197,.32);border-radius:12px 3px 12px 3px;background:rgba(9,25,37,.92);color:var(--paper);box-shadow:0 12px 26px rgba(2,9,17,.32);transition:transform .2s ease,border-color .2s ease,box-shadow .2s ease;overflow:visible}.world-map-pin:hover{transform:translate(-50%,-56%) scale(1.03);border-color:var(--copper);box-shadow:0 18px 32px rgba(2,9,17,.48)}.world-map-pin--open{border-color:rgba(213,138,74,.78)}.world-map-pin--cleared{border-color:rgba(127,208,192,.82);box-shadow:0 0 0 2px rgba(127,208,192,.12),0 14px 28px rgba(2,9,17,.35)}.world-map-pin__scene{grid-column:1 / -1;position:relative;height:86px;margin:-.35rem -.35rem .35rem;border-radius:10px 2px 0 0;overflow:hidden;background:#102436}.world-map-pin__scene:after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,rgba(5,13,21,.62),transparent 55%);pointer-events:none}.world-map-pin__scene img{position:absolute;width:100%;height:100%;object-fit:cover;object-position:center;display:block}.world-map-pin__scene .world-map-pin__terrain{width:55%;height:62%;right:0;left:auto;top:auto;bottom:-.1rem;object-fit:contain;z-index:2;filter:drop-shadow(0 5px 4px rgba(0,0,0,.38))}.world-map-pin__scene .world-map-pin__character{width:42%;height:70%;left:0;top:auto;bottom:-.1rem;object-fit:contain;object-position:left bottom;z-index:3;filter:drop-shadow(0 5px 4px rgba(0,0,0,.38))}.world-map-pin__orb{grid-row:2 / span 2;display:grid;place-items:center;width:2.1rem;height:2.1rem;border-radius:50%;background:#235264;border:2px solid var(--mint);color:var(--paper);font:900 .78rem Georgia,serif}.world-map-pin--open .world-map-pin__orb{background:#865b3e;border-color:var(--copper)}.world-map-pin--cleared .world-map-pin__orb{background:#2d806e;border-color:var(--mint)}.world-map-pin__label{display:flex;flex-direction:column;gap:.12rem;min-width:0}.world-map-pin__label strong{font:700 .8rem Georgia,serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.world-map-pin__label small,.world-map-pin__boss{color:#a9c2bf;font:700 .61rem ui-monospace,monospace}.world-map-pin__boss{grid-column:2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--copper)}.continuous-map__entry,.continuous-map__finish{position:absolute;z-index:4;padding:.3rem .55rem;border:1px solid rgba(242,227,197,.25);border-radius:4px;background:rgba(8,20,31,.74);color:var(--paper);font:700 .62rem ui-monospace,monospace;letter-spacing:.08em}.continuous-map__entry{left:2%;top:4%}.continuous-map__finish{right:2%;bottom:3%}.world-boss-gallery{padding:1rem;border:1px solid rgba(242,227,197,.16);border-radius:15px 4px 15px 4px;background:rgba(5,15,24,.36);margin-bottom:1rem}.world-boss-gallery h3{margin:.35rem 0;color:var(--paper);font-family:Georgia,serif}.world-boss-gallery p{color:#a9c2bf;font-size:.82rem}.world-boss-gallery__grid{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:.55rem;margin-top:.8rem}.boss-gallery-card{margin:0;min-width:0;border:1px solid rgba(242,227,197,.16);border-radius:9px 2px 9px 2px;background:linear-gradient(160deg,rgba(28,54,65,.8),rgba(7,18,28,.88));overflow:hidden}.boss-gallery-card img{width:100%;height:112px;display:block;object-fit:contain;filter:drop-shadow(0 7px 5px rgba(0,0,0,.3));animation:phase401-float 7s ease-in-out infinite}.boss-gallery-card:nth-child(even) img{animation-delay:-2.5s}.boss-gallery-card figcaption{display:grid;gap:.15rem;padding:.45rem}.boss-gallery-card figcaption strong{font-size:.68rem;color:var(--paper);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.boss-gallery-card figcaption small{font-size:.58rem;color:var(--mint);line-height:1.25}.world-card__visual{position:relative!important}.world-card__terrain-hero{position:absolute;z-index:2;left:1rem;bottom:-.55rem;width:37%;height:43%;object-fit:contain;filter:drop-shadow(0 10px 7px rgba(0,0,0,.4));animation:phase401-float 8s ease-in-out infinite}.world-card__terrain-gallery{display:grid;grid-template-columns:repeat(3,1fr);gap:.35rem;margin:.65rem 0}.world-card__terrain{margin:0;min-width:0;border:1px solid rgba(242,227,197,.14);border-radius:8px 2px 8px 2px;background:rgba(4,15,23,.42);overflow:hidden}.world-card__terrain img{display:block;width:100%;height:66px;object-fit:contain;filter:drop-shadow(0 4px 3px rgba(0,0,0,.3))}.world-card__terrain figcaption{padding:.2rem .3rem;color:#a9c2bf;font:600 .57rem ui-monospace,monospace;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.world-boss{display:grid!important;grid-template-columns:92px 1fr;gap:.7rem;align-items:center}.world-boss__art{position:relative;width:92px;height:92px;border-radius:12px 3px 12px 3px;background:radial-gradient(circle,rgba(213,138,74,.18),rgba(8,20,31,.32));overflow:hidden}.world-boss__art img{width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 7px 5px rgba(0,0,0,.35));animation:phase401-float 8s ease-in-out infinite}.world-boss__badge{position:absolute;left:.25rem;bottom:.25rem;padding:.15rem .25rem;border-radius:3px;background:var(--copper);color:var(--ink);font:900 .53rem ui-monospace,monospace}.world-boss>div:last-child{display:grid;gap:.22rem}.world-boss>div:last-child span{color:var(--copper)!important}.learning-feedback{display:grid;grid-template-columns:minmax(0,1fr) 100px 108px;gap:1rem;align-items:center;margin:0 0 1rem;padding:.85rem 1rem;border:1px solid rgba(242,227,197,.2);border-radius:14px 4px 14px 4px;background:linear-gradient(110deg,rgba(17,47,55,.78),rgba(14,29,43,.84));overflow:hidden}.learning-feedback--repair{border-color:rgba(231,125,98,.58);background:linear-gradient(110deg,rgba(94,48,47,.44),rgba(14,29,43,.84))}.learning-feedback--success,.learning-feedback--mastery{border-color:rgba(127,208,192,.58)}.learning-feedback__copy h3{margin:.25rem 0;color:var(--paper);font-family:Georgia,serif}.learning-feedback__copy p{margin:.2rem 0;color:#c1d2cf;font-size:.84rem;line-height:1.45}.learning-feedback__copy small{color:var(--mint);font:600 .64rem ui-monospace,monospace}.learning-feedback__characters{position:relative;height:100px}.learning-feedback__characters img{width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 7px 6px rgba(0,0,0,.35));animation:phase401-float 5.5s ease-in-out infinite}.learning-feedback__spark{position:absolute;right:0;top:.1rem;display:grid;place-items:center;width:1.5rem;height:1.5rem;border-radius:50%;background:var(--copper);color:var(--ink);font-weight:900}.learning-feedback__boss{position:relative;height:100px;border-left:1px solid rgba(242,227,197,.16);padding-left:.65rem}.learning-feedback__boss img{width:100%;height:80px;object-fit:contain;filter:drop-shadow(0 7px 5px rgba(0,0,0,.35))}.learning-feedback__boss span{display:block;color:var(--copper);font:900 .56rem ui-monospace,monospace;text-align:center}.character-action-showcase{margin-top:1.2rem;padding-top:1rem;border-top:1px solid rgba(242,227,197,.18)}.character-action-showcase h3{margin:.25rem 0;color:var(--paper);font-family:Georgia,serif}.character-action-showcase__grid{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:.45rem;margin-top:.75rem}.character-action-tile{margin:0;border:1px solid rgba(242,227,197,.15);border-radius:8px 2px 8px 2px;background:rgba(5,16,26,.44);overflow:hidden}.character-action-tile>div{height:120px;background:radial-gradient(circle at 50% 70%,rgba(127,208,192,.12),transparent 54%)}.character-action-tile img{width:100%;height:100%;display:block;object-fit:contain;filter:drop-shadow(0 7px 5px rgba(0,0,0,.3))}.character-action-tile figcaption{display:grid;gap:.15rem;padding:.35rem}.character-action-tile strong{color:var(--paper);font-size:.6rem;line-height:1.2}.character-action-tile small{color:var(--mint);font-size:.56rem;line-height:1.2}.has-asset-fallback{background:rgba(213,138,74,.08)!important;border:1px dashed rgba(242,227,197,.4)!important}.has-asset-fallback:after{content:"本地素材待恢复";display:grid;place-items:center;position:absolute;inset:0;color:var(--paper);font:700 .62rem ui-monospace,monospace}.map-node{min-height:44px}.map-stage__viewport{overflow:auto;scroll-behavior:smooth}.world-map-pin{min-height:44px}.world-map-pin:focus-visible,.map-node:focus-visible{outline:3px solid var(--paper);outline-offset:3px}@keyframes phase401-route{to{stroke-dashoffset:-30}}@keyframes phase401-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
@media(max-width:1120px){.world-boss-gallery__grid{grid-template-columns:repeat(4,minmax(0,1fr))}.character-action-showcase__grid{grid-template-columns:repeat(4,minmax(0,1fr))}}
@media(max-width:820px){.continuous-map__canvas{min-height:1800px;margin:.2rem .5rem .6rem}.continuous-map__path--desktop{display:none}.continuous-map__path--mobile{display:block}.continuous-map__path--mobile path{stroke-dasharray:2 1.5}.world-map-pin{left:50%;top:var(--mobile-top);width:min(82%,315px);transform:translate(-50%,-50%);grid-template-columns:2.4rem 1fr}.world-map-pin:hover{transform:translate(-50%,-53%) scale(1.02)}.world-map-pin__scene{height:118px}.world-map-pin__orb{width:2.4rem;height:2.4rem}.world-boss-gallery__grid{grid-template-columns:repeat(2,minmax(0,1fr))}.boss-gallery-card img{height:132px}.learning-feedback{grid-template-columns:1fr 82px}.learning-feedback__boss{display:none}.character-action-showcase__grid{grid-template-columns:repeat(4,minmax(0,1fr))}.character-action-tile>div{height:104px}.map-stage__viewport{touch-action:pan-y}.world-card__terrain-hero{width:32%;height:36%}.workbench-layout{grid-template-columns:minmax(0,1fr)!important}.workbench-main,.workbench-side{min-width:0}}
@media(max-width:520px){.continuous-map__legend{font-size:.6rem;padding:.65rem}.world-map-pin{width:88%}.world-map-pin__scene{height:105px}.world-boss-gallery{padding:.7rem}.world-boss-gallery__grid{gap:.35rem}.boss-gallery-card img{height:112px}.world-card__terrain-gallery{gap:.25rem}.world-card__terrain img{height:54px}.world-boss{grid-template-columns:76px 1fr;gap:.5rem}.world-boss__art{width:76px;height:76px}.learning-feedback{grid-template-columns:1fr 74px;padding:.7rem}.learning-feedback__copy p{font-size:.76rem}.character-action-showcase__grid{grid-template-columns:repeat(2,minmax(0,1fr))}.character-action-tile>div{height:126px}}
@media(prefers-reduced-motion:reduce){.continuous-map__path path,.boss-gallery-card img,.world-card__terrain-hero,.world-boss__art img,.learning-feedback__characters img{animation:none}}
.world-card__visual{height:320px!important;min-height:320px!important;align-self:start}
.world-map{display:block!important}
.character-art,.character-action-tile img,.learning-feedback__characters img,.world-card__guide img,.world-map-pin__scene .world-map-pin__character{filter:none!important}
@media(max-width:820px){.world-card__visual{height:240px!important;min-height:240px!important}}
@media(max-width:520px){.world-card__visual{height:185px!important;min-height:185px!important}}
`;

const phase5StyleRules = `
.phase5-onboarding{margin:0 0 1rem;padding:1rem 1.15rem;border:1px solid rgba(127,208,192,.5);border-radius:16px 4px 16px 4px;background:linear-gradient(110deg,rgba(23,65,70,.92),rgba(17,37,51,.94));box-shadow:0 12px 30px rgba(2,9,17,.22)}
.phase5-onboarding__meta{display:flex;justify-content:space-between;align-items:center;gap:1rem;color:#f2e3c5}.phase5-onboarding__meta strong{font:700 .8rem ui-monospace,monospace;color:#7fd0c0}.phase5-onboarding__progress{height:.3rem;margin:.65rem 0 .9rem;background:#0a1722}.phase5-onboarding__progress span{display:block;height:100%;background:linear-gradient(90deg,#7fd0c0,#d58a4a)}.phase5-onboarding__body{display:flex;justify-content:space-between;align-items:flex-end;gap:1rem}.phase5-onboarding h2{margin:.1rem 0 .4rem;font-family:Georgia,serif;color:#f2e3c5}.phase5-onboarding p{max-width:70ch;margin:.25rem 0;color:#d5dfdc;line-height:1.55}.phase5-onboarding small{color:#9eb3b1}.phase5-onboarding__actions{display:flex;align-items:flex-end;gap:.55rem;min-width:14rem}.onboarding-goal{min-width:15rem;color:#d9e2df;font-size:.8rem}.onboarding-goal select{margin-top:.3rem}.boss-launch{margin-top:.45rem;background:#d58a4a;color:#172436;font-size:.72rem;padding:.5rem .7rem}.boss-challenge{border:1px solid rgba(213,138,74,.55);border-radius:16px 4px 16px 4px;padding:1.15rem;background:linear-gradient(130deg,rgba(75,51,36,.7),rgba(14,28,41,.94));box-shadow:0 16px 36px rgba(2,9,17,.22)}.boss-challenge h2{margin:.25rem 0;font-family:Georgia,serif;color:#f2e3c5}.boss-challenge__status{display:flex;align-items:center;gap:.7rem;margin:.8rem 0;color:#d5dfdc}.boss-challenge__ability{color:#7fd0c0;font-weight:700}.boss-challenge textarea{min-height:260px;margin:.65rem 0;font-family:ui-monospace,SFMono-Regular,Menlo,monospace}.boss-challenge .status-line{overflow-wrap:anywhere}@media(max-width:680px){.phase5-onboarding__body{display:grid}.phase5-onboarding__actions{min-width:0}.onboarding-goal{min-width:0;width:100%}.boss-challenge__status{align-items:flex-start;flex-direction:column}}
`;

function styles(): string { return WARM_THEME_BASE + `:root{color-scheme:dark;font-family:system-ui,sans-serif;color:#f5f7ff;background:#101827}*{box-sizing:border-box}body{margin:0;background:radial-gradient(circle at 85% 0%,#284574,#101827 42%,#0d1422)}button,input,textarea,select{font:inherit}button{cursor:pointer;border:0;border-radius:999px;background:#ffd078;color:#111827;font-weight:800;padding:.7rem 1rem}button.ghost{background:transparent;color:#dbe5f8;border:1px solid #4b6595}button.active{background:#9ff0c4}button:disabled{cursor:not-allowed;opacity:.45}textarea,input,select{width:100%;color:#f5f7ff;background:#0b1220;border:1px solid #405b8d;border-radius:10px;padding:.7rem}textarea{min-height:120px}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#08101d;border-radius:10px;padding:.8rem;max-height:330px;overflow:auto}.app-shell,.loading-shell,.error-shell{width:min(1440px,100%);margin:0 auto;padding:clamp(1rem,3vw,2.5rem)}.hero,.map-section,.current-section,.workbench-section,.lab-section,.projects-section,.progress-section,.knowledge-section,.settings-section{background:rgba(20,32,55,.92);border:1px solid #344d7d;border-radius:20px;padding:1.2rem;margin-bottom:1rem}.hero{display:flex;justify-content:space-between;gap:1rem}.hero-state{display:flex;flex-direction:column;gap:.4rem;color:#9ff0c4;font-size:.78rem}.product-nav,.actions,.lab-nav,.lesson-actions{display:flex;flex-wrap:wrap;gap:.5rem;margin:0 0 1rem}.guide-row{display:grid;grid-template-columns:repeat(2,1fr);gap:1rem;margin-bottom:1rem}.primary-view[hidden]{display:none!important}.world-map{display:grid;grid-template-columns:repeat(2,1fr);gap:1rem}.world-card{border:1px solid #3c5687;border-radius:16px;padding:.9rem;background:#14233d}.world-card__header{display:flex;justify-content:space-between;gap:1rem}.world-card__header p{color:#aabbd8}.world-levels{display:grid;grid-template-columns:repeat(2,1fr);gap:.55rem}.map-node{display:flex;gap:.5rem;align-items:center;text-align:left;border-radius:12px;padding:.7rem;background:#172744;color:#f5f7ff;border:1px solid #3d5889}.map-node:disabled{opacity:.5}.map-node[data-status=COMPLETED],.map-node[data-status=MASTERED]{border-color:#68d7a2}.map-node.is-selected{outline:2px solid #ffd078}.map-node__number{color:#ffd078;font-weight:900}.map-node__body{display:flex;flex-direction:column}.map-node__body small{color:#aabbd8}.section-heading,.workbench-heading{display:flex;justify-content:space-between;gap:1rem;align-items:flex-start}.workbench-layout{display:grid;grid-template-columns:1.15fr .85fr;gap:1rem}.workbench-main,.project-card,.panel,.mastery-panel,.lesson-renderer>section,.lesson-renderer>details,.exercise-renderer{border:1px solid #3c5687;border-radius:12px;padding:.8rem;background:#172744;margin-bottom:.7rem}.exercise-renderer__header{display:flex;justify-content:space-between;gap:1rem;margin-bottom:.5rem}.exercise-field small{display:block;color:#91a8ca;margin-top:.25rem}.logic-preview{margin-top:.6rem;color:#ffd078}.logic-block{background:#284574;color:#f5f7ff}.advanced-input{margin:.7rem 0}.file-button{display:inline-flex;align-items:center;gap:.4rem;padding:.7rem 1rem;border:1px solid #4b6595;border-radius:999px;color:#dbe5f8;cursor:pointer}.file-button input{display:none}.mastery-panel{border-color:#68d7a2;background:rgba(104,215,162,.08)}.workflow-canvas{display:flex;flex-wrap:wrap;gap:.6rem;margin:.6rem 0 1rem;padding:.8rem;border:1px dashed #6686b9;border-radius:12px;background:#0e1a2d}.workflow-node{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:.5rem;padding:.55rem .7rem;border:1px solid #5f83b8;border-radius:10px;background:#1b3153;min-width:260px}.workflow-node__type{color:#ffd078;font-size:.72rem;font-weight:900}.workflow-connect{display:grid;grid-template-columns:1fr 120px 1fr auto;gap:.5rem;align-items:end}.field-label,label{display:block;margin:.7rem 0 .3rem}.status-pill,.xp-badge{border-radius:999px;padding:.35rem .65rem;background:#ffd078;color:#132036;font-size:.78rem;font-weight:800}.status-line{color:#9ff0c4;font-weight:800}.hint-box{color:#dbe5f8;border-left:3px solid #ffd078;padding:.6rem;background:rgba(255,208,120,.08)}.eyebrow{color:#9bbdff;font-size:.75rem;letter-spacing:.08em;text-transform:uppercase}.small{color:#aabbd8;font-size:.85rem}.empty-state{color:#aabbd8}.project-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:.8rem}.form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.7rem}.loading-shell,.error-shell{min-height:100vh;display:grid;align-content:center}@media(max-width:980px){.world-map,.project-grid{grid-template-columns:1fr 1fr}.hero,.workbench-layout,.workflow-connect{display:grid;grid-template-columns:1fr}}@media(max-width:620px){.world-map,.world-levels,.project-grid,.guide-row,.form-grid{grid-template-columns:1fr}.world-card__header{display:block}}`; }
