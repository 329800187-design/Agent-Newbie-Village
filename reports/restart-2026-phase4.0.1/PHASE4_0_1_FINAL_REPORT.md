# Agent 新手村 2.0 · Phase 4.0.1 最终交付报告

## 1. 结论

Phase 4.0.1 已完成本地实现、构建、浏览器回归、视觉证据和离线包生成。原 Phase 4.0 的假动作槽位、CSS-only Boss、语义-only terrain 和卡片式地图已替换为真实素材与连续空间地图。

```ini
TASK=AGENT_NEWBIE_VILLAGE_PHASE_4_0_1
MODE=AUTONOMOUS_CONTINUOUS_IMPLEMENTATION
STATUS=COMPLETE
BASELINE_BRANCH=restart-2026/phase4.0-visual-reconstruction
BASELINE_HEAD=0081bae21a30b003356064bb9d8594c20fe0d870
TARGET_BRANCH=restart-2026/phase4.0.1-game-art-completion
PACKAGED_SOURCE_COMMIT=7f7b305351d1637f1d092ad7d9d47114da329a2c
CORE_RUNTIME_CHANGED=NO
COURSE_SCHEMA_CHANGED=VISUAL_REGISTRY_ONLY
COURSE_DATA_CHANGED=NO
LEGACY_ID_CHANGED=NO
BUILD_SCRIPT_CHANGED=NO
DEPENDENCIES_CHANGED=NO
SAVE_SCHEMA_CHANGED=NO
PAID_API=NO
ONLINE_RELEASE_DOWNLOADED=NO
MAIN_PUSHED=NO
FORMAL_RELEASE=NO
WINDOWS_NATIVE_GUI=NOT_VERIFIED
```

工作区最终仍会显示 `WORKTREE_CLEAN=NO`，原因是基线中已经存在的 Phase 3 报告目录未被清理；本轮没有重置、覆盖或删除这些目录。Phase 4.0.1 自身的实现和报告文件均在目标分支中保留。

## 2. 本轮完成内容

- 培培、小黑各 8 个独立透明 PNG 动作，共 16 个；文件 Hash 不重复，接入首页、地图、课程错误/成功反馈和成就页。
- 8 个世界各自拥有独立 Boss 图像、名称、角色职责和通关语义。
- 8 个世界各 3 个真实场景组件，共 24 个 terrain/建筑/装饰素材。
- 8 个世界主视觉和 8 个地图背景继续保留并接入连续地图。
- 桌面端使用坐标布局、SVG 路径、入口/节点/Boss/终点；移动端使用独立的纵向路线，不是简单缩小桌面网格。
- 地图支持拖动、缩放、重置、世界跳转、39 个 Unit 节点、解锁态和进度态。
- 反馈场景由真实学习状态驱动：READY、REPAIR、SUCCESS、MASTERY；失败会切换小黑警示动作，修复后生成 accepted artifact。
- Asset Registry 改为读取自动生成的真实元数据：尺寸、比例、Alpha、文件大小和 SHA256；本轮生成 67 条文件元数据。
- 针对窄屏完成态工作台的双栏最小宽度问题增加移动端单栏规则，验证 390/360 等移动宽度不横向溢出。

素材来源在注册表中明确为 `PHASE4_IMAGEGEN` 或 `PHASE4_DERIVED_CROP`，许可证标记为 `INTERNAL_GENERATED`；没有下载或覆盖线上 Release 素材。完成反馈的世界插画槽位当前标为 `DERIVED`，使用对应世界 Boss 图像作为状态化展示，后续可在美术确认后替换为独立通关插画，不改变运行时接口。

## 3. 机器检查与真实验收

| 检查 | 结果 | 证据 |
|---|---|---|
| 角色动作 | PASS | 培培 8/8、小黑 8/8；16 个不同 SHA256；透明通道存在 |
| Boss | PASS | `WORLD_BOSS_ART=8/8` |
| Terrain | PASS | `WORLD_TERRAIN_ASSETS=24` |
| Asset Registry | PASS | 自动扫描 67 条；注册表文件 Hash/尺寸与实际文件一致 |
| 空间地图 | PASS | 8 个坐标世界、连续 SVG 路径、拖动/缩放/跳转 |
| Unit 绑定 | PASS | 39/39 节点仍由课程注册表绑定 |
| 解锁/进度 | PASS | 运行时状态渲染为 `LOCKED/OPEN/CLEARED` 与主线进度百分比 |
| 页面集成 | PASS | 首页、地图、课程、Lab、完成/成就页均有真实检查 |
| Phase 4.0.1 视觉 E2E | PASS | 源码构建 39/39；无 pageerror、console error、失败请求 |
| Mac 包视觉 E2E | PASS | 解包后的 Mac 离线包 39/39 |
| TypeScript | PASS | `npm run typecheck:phase2` |
| 全量 Vitest | PASS | 38 files / 192 tests |
| 既有产品浏览器回归 | PASS | 33/33；无 pageerror、console error、资源请求失败 |
| Vite 构建 | PASS | `npm run build:learner`；仅保留既有 warning |
| 视口矩阵 | PASS | 1440×900、1280×800、1024×768、768×1024、390×844、360×800；地图和课程无横向溢出 |
| Windows 静态包 | PASS | PE `MZ`、批处理 CRLF、运行时清单完整 |
| Windows 原生 GUI/UAT | NOT_VERIFIED | 当前执行环境为 macOS，没有 Windows 原生运行器 |

完整命令与结果见 [phase401-machine-check.log](evidence/phase401-machine-check.log)，浏览器检查明细见 [visual-checks.json](evidence/visual/visual-checks.json)。

## 4. 真实产品截图

以下图片均来自最终构建的真实运行页面，不是素材预览页：

- [桌面首页/地图长截图](evidence/visual/desktop-home-map.png)
- [桌面连续空间地图](evidence/visual/desktop-continuous-map.png)
- [桌面 Boss 展示](evidence/visual/desktop-boss-gallery.png)
- [桌面角色动作展示](evidence/visual/desktop-character-actions.png)
- [桌面课程页](evidence/visual/desktop-course.png)
- [桌面 Lab 页](evidence/visual/desktop-lab.png)
- [桌面完成/成就页](evidence/visual/desktop-completion.png)
- [桌面世界 01](evidence/visual/desktop-world-01.png) · [世界 02](evidence/visual/desktop-world-02.png) · [世界 03](evidence/visual/desktop-world-03.png) · [世界 04](evidence/visual/desktop-world-04.png)
- [桌面世界 05](evidence/visual/desktop-world-05.png) · [世界 06](evidence/visual/desktop-world-06.png) · [世界 07](evidence/visual/desktop-world-07.png) · [世界 08](evidence/visual/desktop-world-08.png)
- [移动首页](evidence/visual/mobile-home.png) · [移动地图](evidence/visual/mobile-map.png) · [移动课程页](evidence/visual/mobile-course.png)

截图 SHA256：

```text
desktop-boss-gallery.png b0c1d47a8df99cd1b7ecbfa5ad99cf43230f4288564b8670ad1bc17e0ee63869
desktop-character-actions.png 41f10cb3ffe98210baaff24b24d4a832a7d6641862bb9733015518c6b1df222f
desktop-completion.png f24856f81605553926f74a4cabf005f66aa1eea58c0d2d58c9514bc4641d9d6b
desktop-continuous-map.png 011e5b135e65ac2700ec61700ce85d8db59e08bca117f23b459d21450f46d75e
desktop-course.png a9edbc8fadaa4e0cd507c66cd23603f76d222a54b69bb766910ad5e36b3608ee
desktop-home-map.png 80577476c9f351d87c35868395f35c949067c5183f2bd56481e607fa59a2e37e
desktop-lab.png 35dbc919e8ded43106b66c54474cdc8d0bca05d8d54f8333770b10b2e5bc5f00
desktop-world-01.png d00d7bce82edd3db0d825ad1daba031620bdb753bab95825d779f2943ba3d8cf
desktop-world-02.png 920fc59fe7f2f5631e152899ff2497f426a5ea8cbc39f01b679d457118c9d170
desktop-world-03.png 3244f8f6943b1f21d32c65b1fc9d5724326c0ddb8f1a1b92a9d5cd3ad4199e70
desktop-world-04.png 6aa07c6c8413eb84a13a2303e33527c11670fc2a43b70094272f684eac8d15d7
desktop-world-05.png f3768d14df2f4964d1468b45b56b1050e9b52e5381d0e3c5c08ce6d487e88a35
desktop-world-06.png 72922cb3bf27ea53d6274fc7286e64c2e60387c375791e0857bd4a211a2970c2
desktop-world-07.png 066425829c3c47dfc1c216f4bcca975abc14801a1ea49b14ea7236d60c436d10
desktop-world-08.png dc6d84a66e212929bf61d87394110365c32d5002d258703daa8b5ee2bcdbc8d1
mobile-course.png 4862204c43689cccc8464a9791862d68bf53b6be59f0840faa5541940aedace2
mobile-home.png 0d49bd4dc5850389b6a2fa5cf275fb0bef022190e5b7a81269e32b3e4bf11b01
mobile-map.png 57706d39f7b839610ba0e9aa12f4330a14777a1b249578832c5c632d64353de2
```

## 5. 交付包

- [Mac ARM64 ZIP](/Users/mac/Desktop/Agent新手村-Phase4.0.1-可体验版/Agent新手村-Mac-ARM64.zip)  
  `SHA256=6aed73dfe5de3e5fcd5010c280cf80fcb5bd2fc9893579189c1aabbf2cb20f8e`
- [Windows x64 ZIP](/Users/mac/Desktop/Agent新手村-Phase4.0.1-可体验版/Agent新手村-Windows-x64.zip)  
  `SHA256=bd6ac14853236cc660d83512c79f0253f33d9c650402142b6b22d94fa8e2bf24`
- [交付清单 JSON](/Users/mac/Desktop/Agent新手村-Phase4.0.1-可体验版/DELIVERY_MANIFEST.json)

包内运行时：

```ini
NODE_VERSION=v26.15.0
MAC_NODE_SHA256=01664f317e265db40aafb46abcc7c3800fda6f315a07349219d9041da0722e8b
WINDOWS_NODE_SHA256=833569f1bb586ea2e7547383f02b5f1fc3fb70fd9204399c40625603c3794588
MAC_PACKAGE_BYTES=116574409
WINDOWS_PACKAGE_BYTES=110430716
```

Mac 包已使用包内 Node 启动、访问 `HTTP 200`、通过产品身份校验，并在停止后确认端口释放。Windows 包只做静态完整性检查；不得把它写成 Windows 原生运行通过。

## 6. 文件范围

本轮主要变更：

- `apps/learner/public/art/bosses/`：8 个 Boss PNG。
- `apps/learner/public/art/characters/actions/`：16 个角色动作 PNG。
- `apps/learner/public/art/terrain/`：24 个 terrain PNG。
- `apps/learner/public/art/phase4-asset-manifest.json`：自动生成的元数据清单。
- `packages/course-schema/src/phase4-asset-metadata.ts`：生成的 TypeScript 元数据。
- `packages/course-schema/src/phase4-visual-registry.ts`：真实资源、动作、Boss、地形和地图坐标注册。
- `apps/learner/src/phase32-world-map.ts`、`phase32-shell.ts`、`character-guide.ts`：地图、反馈和页面接入。
- `tools/generate_phase401_asset_manifest.mjs`、`tools/package_phase401.mjs`：元数据生成和 Phase 4.0.1 打包入口。
- `tests/phase401_visual_assets.test.js`、`tests/phase401_visual_e2e.js`：资源与产品级视觉检查。

完整 Git 文件清单和只读状态见 [git-state.txt](evidence/git-state.txt)。

## 7. 遗留项与下一步

- 必须在 Windows 原生环境完成启动、浏览器、触控/窗口和停止流程 UAT；当前状态严格保留为 `NOT_VERIFIED`。
- 产品负责人需要审阅真实截图中的角色动作、Boss 和场景美术质量；技术检查通过不等于美术方向自动批准。
- 完成反馈槽位目前是 `DERIVED` Boss 展示；若负责人要求独立通关插画，应单独生成/审批素材后替换，不需要改课程数据或学习运行时。
- 本分支未推送、未创建正式 Release；等待产品负责人审阅后再决定是否进入下一阶段。

等待产品负责人最终审阅。

