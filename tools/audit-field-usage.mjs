import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const saveSystem = readFileSync(join(root, "packages/learning-runtime/src/save-system.ts"), "utf8");
const shell = readFileSync(join(root, "apps/learner/src/phase32-shell.ts"), "utf8");
const reportDir = join(root, "reports/restart-2026-phase3.2.4");
const fields = [
  ["profile", "存档", "运行时与存档", "用户显示名和 profileId；不得预置测试用户"],
  ["courseProgress", "存档", "运行时与存档", "课程进度兼容容器"],
  ["unitProgress", "存档", "运行时与存档", "39 Unit 的权威进度"],
  ["lessonProgress", "存档", "运行时与存档", "课程 lesson 进度兼容容器"],
  ["attempts", "存档", "运行时与存档", "失败/重试/完成尝试记录"],
  ["evidence", "存档", "运行时与存档", "Trace、验证和验收证据"],
  ["artifacts", "存档", "运行时与存档", "可导出的学习作品"],
  ["achievements", "存档", "运行时与展示", "成就和 8 Boss 状态"],
  ["memory", "存档", "运行时与存档", "按 session/task/project 隔离的记忆"],
  ["settings.language", "设置", "展示", "语言选择；保留"],
  ["settings.theme", "设置", "展示/历史兼容", "旧 village-night 只读迁移，新写入 village-warm"],
  ["settings.productVersion", "设置", "调试/迁移", "当前产品迁移边界"],
  ["settings.courseExperienceVersion", "设置", "调试/迁移", "课程体验版本"],
  ["settings.currentPage", "设置", "运行时", "重启后恢复当前页面"],
  ["settings.reducedMotion", "设置", "运行时/展示", "减少动画偏好"],
  ["settings.audio", "设置", "运行时/展示", "音频静音和音量设置"],
  ["settings.favoriteReferenceIds", "设置", "展示", "知识卡收藏"],
  ["settings.prologueIndex", "设置", "运行时", "入村引导位置"],
  ["migrationReceipts", "存档", "调试/迁移", "历史兼容的幂等收据"],
];
const output = fields.map(([field, category, kind, conclusion]) => ({
  field,
  category,
  kind,
  conclusion,
  staticReferences: [saveSystem, shell].filter(source => source.includes(field.split(".").at(-1))).length,
}));
const forbiddenProductionData = ["test-user", "test-progress", "playwright-report", "ci-fixture"].filter(token => shell.includes(token));
const report = { generatedAt: new Date().toISOString(), sourceFiles: ["packages/learning-runtime/src/save-system.ts", "apps/learner/src/phase32-shell.ts"], fields: output, forbiddenProductionData, status: forbiddenProductionData.length === 0 ? "PASS" : "FAIL" };
writeFileSync(join(reportDir, "FIELD_USAGE_INVENTORY.json"), `${JSON.stringify(report, null, 2)}\n`);
const markdown = [
  "# 字段使用清单",
  "",
  `生成时间: ${report.generatedAt}`,
  "",
  "| 字段 | 分类 | 类型 | 结论 | 静态引用源数 |",
  "|---|---|---|---|---:|",
  ...output.map(item => `| \`${item.field}\` | ${item.category} | ${item.kind} | ${item.conclusion} | ${item.staticReferences} |`),
  "",
  `PRODUCTION_TEST_DATA_SCAN=${report.status}`,
  "",
  "说明：旧 `settings.theme` 只通过迁移读取并立即规范化；历史 migration receipt、39 Unit、8 Boss、项目和音频字段不删除。",
].join("\n");
writeFileSync(join(reportDir, "FIELD_USAGE_INVENTORY.md"), `${markdown}\n`);
console.log(`FIELD_COUNT=${output.length}`);
console.log(`PRODUCTION_TEST_DATA_SCAN=${report.status}`);
process.exitCode = report.status === "PASS" ? 0 : 1;
