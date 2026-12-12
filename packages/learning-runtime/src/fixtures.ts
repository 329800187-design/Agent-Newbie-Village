import type { FixtureSource } from "./types";
import { sha256Json } from "./canonical";

export const DEFAULT_FIXTURES: FixtureSource[] = [
  {
    path: "fixtures/work-brief/project_notes.md",
    content: "# 项目笔记\n- 本周目标：整理客户反馈并形成结构化简报。\n- 已知状态：资料来自内部演示项目。\n",
  },
  {
    path: "fixtures/work-brief/weekly_updates.md",
    content: "# 周报更新\n- 进展：完成资料收集和第一轮分类。\n- 风险：仍有一项反馈来源需要确认。\n",
  },
  {
    path: "fixtures/work-brief/meeting_notes.md",
    content: "# 会议记录\n- 决定：先输出摘要、事实、未知项和下一步。\n- 待办：验证每条事实的来源文件。\n",
  },
  {
    path: "fixtures/work-brief/output_template.md",
    content: "# 输出模板\n- summary\n- facts\n- unknowns\n- next_steps\n",
  },
];

export async function hashFixtureSet(sources: FixtureSource[]): Promise<string> {
  return sha256Json(
    [...sources]
      .sort((left, right) => left.path.localeCompare(right.path))
      .map((source) => ({ path: source.path, content: source.content })),
  );
}
