export interface Phase30ContentModule {
  contentId: string;
  contentVersion: string;
  curriculumVersion: string;
  lastReviewedAt: string;
  sourceReference: string;
  compatibilityStatus: "STABLE" | "DYNAMIC_REVIEW_REQUIRED";
  kind: "STABLE" | "DYNAMIC";
  changelog: string[];
}

export const PHASE30_CONTENT_MODULES: readonly Phase30ContentModule[] = [
  {
    contentId: "agent-architecture-boundaries",
    contentVersion: "1.0.1",
    curriculumVersion: "agent-village-3.0.2-curriculum-v1",
    lastReviewedAt: "2026-12-18",
    sourceReference: "local-course-contract",
    compatibilityStatus: "STABLE",
    kind: "STABLE",
    changelog: ["保留 Prompt、Context、Memory、Tool、Workflow、Eval 的长期概念边界。"],
  },
  {
    contentId: "runtime-evidence-and-safety",
    contentVersion: "1.0.1",
    curriculumVersion: "agent-village-3.0.2-curriculum-v1",
    lastReviewedAt: "2026-12-18",
    sourceReference: "local-runtime-contract",
    compatibilityStatus: "STABLE",
    kind: "STABLE",
    changelog: ["所有完成状态仍来自 Runtime、ExecutionReceipt 和独立验证。"],
  },
  {
    contentId: "model-and-api-reference",
    contentVersion: "1.0.1",
    curriculumVersion: "agent-village-3.0.2-curriculum-v1",
    lastReviewedAt: "2026-12-18",
    sourceReference: "offline-technology-reference",
    compatibilityStatus: "DYNAMIC_REVIEW_REQUIRED",
    kind: "DYNAMIC",
    changelog: ["模型版本、兼容 API、MCP 和开发工具作为可替换参考，不成为离线启动依赖。"],
  },
];
