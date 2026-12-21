# 字段使用清单

生成时间: 2026-12-21T10:38:07.646Z

| 字段 | 分类 | 类型 | 结论 | 静态引用源数 |
|---|---|---|---|---:|
| `profile` | 存档 | 运行时与存档 | 用户显示名和 profileId；不得预置测试用户 | 2 |
| `courseProgress` | 存档 | 运行时与存档 | 课程进度兼容容器 | 2 |
| `unitProgress` | 存档 | 运行时与存档 | 39 Unit 的权威进度 | 2 |
| `lessonProgress` | 存档 | 运行时与存档 | 课程 lesson 进度兼容容器 | 2 |
| `attempts` | 存档 | 运行时与存档 | 失败/重试/完成尝试记录 | 2 |
| `evidence` | 存档 | 运行时与存档 | Trace、验证和验收证据 | 2 |
| `artifacts` | 存档 | 运行时与存档 | 可导出的学习作品 | 2 |
| `achievements` | 存档 | 运行时与展示 | 成就和 8 Boss 状态 | 2 |
| `memory` | 存档 | 运行时与存档 | 按 session/task/project 隔离的记忆 | 2 |
| `settings.language` | 设置 | 展示 | 语言选择；保留 | 2 |
| `settings.theme` | 设置 | 展示/历史兼容 | 旧 village-night 只读迁移，新写入 village-warm | 2 |
| `settings.productVersion` | 设置 | 调试/迁移 | 当前产品迁移边界 | 1 |
| `settings.courseExperienceVersion` | 设置 | 调试/迁移 | 课程体验版本 | 1 |
| `settings.currentPage` | 设置 | 运行时 | 重启后恢复当前页面 | 1 |
| `settings.reducedMotion` | 设置 | 运行时/展示 | 减少动画偏好 | 1 |
| `settings.audio` | 设置 | 运行时/展示 | 音频静音和音量设置 | 1 |
| `settings.favoriteReferenceIds` | 设置 | 展示 | 知识卡收藏 | 1 |
| `settings.prologueIndex` | 设置 | 运行时 | 入村引导位置 | 1 |
| `migrationReceipts` | 存档 | 调试/迁移 | 历史兼容的幂等收据 | 2 |

PRODUCTION_TEST_DATA_SCAN=PASS

说明：旧 `settings.theme` 只通过迁移读取并立即规范化；历史 migration receipt、39 Unit、8 Boss、项目和音频字段不删除。
