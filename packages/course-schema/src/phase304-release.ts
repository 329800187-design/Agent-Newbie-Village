export const PHASE304_RELEASE_VERSION = "3.0.4" as const;
export const PHASE304_CURRICULUM_VERSION = "agent-village-3.0.4-curriculum-v1" as const;
export const PHASE304_PROGRESS_MIGRATION_KEY = "course-migration/agent-village-3.0.4" as const;

export interface Phase304ExperienceSurface {
  id: "first-stage" | "agent-studio" | "workflow-studio" | "projects" | "save-restore";
  label: string;
  learnerAction: string;
  evidence: string;
  boundary: string;
}

/**
 * The final-experience contract keeps the release focused on observable
 * learner actions rather than visual claims. Each surface must say what the
 * learner does, what the runtime records, and what the offline boundary is.
 */
export const PHASE304_EXPERIENCE_SURFACES: readonly Phase304ExperienceSurface[] = [
  {
    id: "first-stage",
    label: "第一次学习",
    learnerAction: "完成一个动作并看到结果",
    evidence: "当前步骤、运行状态和学习记录",
    boundary: "不要求外部 API Key",
  },
  {
    id: "agent-studio",
    label: "Agent Studio",
    learnerAction: "配置模型、上下文、工具和停止条件后运行",
    evidence: "配置快照、Tool Trace、Approval 和 Artifact",
    boundary: "本地确定性运行，不伪装远程模型调用",
  },
  {
    id: "workflow-studio",
    label: "Workflow Studio",
    learnerAction: "编辑节点、连接端口、执行并从 Checkpoint 恢复",
    evidence: "Graph、运行状态、Checkpoint 和恢复结果",
    boundary: "浏览器 Worker 与本地运行时，不宣称 OS 级沙箱",
  },
  {
    id: "projects",
    label: "三个作品",
    learnerAction: "修改输入、运行、修复、验证并导出 Bundle",
    evidence: "源文件、配置、Trace、Artifact Manifest 和 Hash",
    boundary: "作品可导出，继续运行仍需相应运行环境",
  },
  {
    id: "save-restore",
    label: "保存与恢复",
    learnerAction: "导出、校验、预览并确认恢复学习状态",
    evidence: "SaveRepository、ProgressStore、ArtifactStore 和备份 Hash",
    boundary: "升级保留历史；卸载不自动删除用户数据",
  },
];

export function validatePhase304Release(): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (PHASE304_EXPERIENCE_SURFACES.length !== 5) errors.push("EXPERIENCE_SURFACE_COUNT_MISMATCH");
  for (const surface of PHASE304_EXPERIENCE_SURFACES) {
    if (!surface.id || !surface.label || !surface.learnerAction || !surface.evidence || !surface.boundary) {
      errors.push(`EXPERIENCE_SURFACE_INCOMPLETE:${surface.id}`);
    }
  }
  return { valid: errors.length === 0, errors };
}

if (!validatePhase304Release().valid) throw new Error("PHASE304_RELEASE_CONTRACT_INVALID");
