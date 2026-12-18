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
    curriculumVersion: "agent-village-3.0.3-curriculum-v1",
    lastReviewedAt: "2026-12-19",
    sourceReference: "local-course-contract",
    compatibilityStatus: "STABLE",
    kind: "STABLE",
    changelog: ["新增模型选择、上下文预算、检索来源与 Agent 运行边界；保留 Prompt、Context、Memory、Tool、Workflow、Eval 的长期概念。"],
  },
  {
    contentId: "runtime-evidence-and-safety",
    contentVersion: "1.0.1",
    curriculumVersion: "agent-village-3.0.3-curriculum-v1",
    lastReviewedAt: "2026-12-19",
    sourceReference: "local-runtime-contract",
    compatibilityStatus: "STABLE",
    kind: "STABLE",
    changelog: ["所有完成状态仍来自 Runtime、ExecutionReceipt 和独立验证；新增本地检索、模型配置和真实错误修复路径。"],
  },
  {
    contentId: "model-and-api-reference",
    contentVersion: "1.0.1",
    curriculumVersion: "agent-village-3.0.3-curriculum-v1",
    lastReviewedAt: "2026-12-19",
    sourceReference: "offline-technology-reference",
    compatibilityStatus: "DYNAMIC_REVIEW_REQUIRED",
    kind: "DYNAMIC",
    changelog: ["模型版本、API、MCP 和开发工具作为可替换参考；3.0.3 对照官方文档更新 function calling、structured outputs、embeddings 与 MCP 说明，不成为离线启动依赖。"],
  },
];
