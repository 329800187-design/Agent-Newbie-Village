# Agent 新手村 2.0 · Phase 4.0 最终交付报告

## 1. 交付结论

Phase 4.0 已完成本地视觉重构、游戏化世界地图、角色母版、响应式布局和离线包验收。

```ini
TASK=AGENT_NEWBIE_VILLAGE_PHASE_4_0
MODE=AUTONOMOUS_CONTINUOUS_PRODUCT_REDESIGN
BRANCH=restart-2026/phase4.0-visual-reconstruction
SOURCE_COMMIT=ddb1114e2cce2492a0c7a1d663c98b852af9c27d
CORE_RUNTIME_CHANGED=NO
COURSE_SCHEMA_CHANGED=NO (VISUAL_REGISTRY_ONLY)
COURSE_DATA_CHANGED=NO
LEGACY_ID_CHANGED=NO
VISUAL_REGISTRY_ADDED=YES
PAID_API=NO
ONLINE_RELEASE_DOWNLOADED=NO
MAIN_PUSH=NO
FORMAL_RELEASE=NO
PHASE2_SCOPE_REGRESSION=NOT_FOUND
```

课程、39 个 Unit、36 个主线、3 个选修、8 个 World、Legacy ID 和学习存档运行链路均保持原有权威来源。本轮新增的是视觉注册表与视觉表现层，不改变课程数据或核心运行时协议。

## 2. 本轮交付

- 五份正式设计文档：`ART_DIRECTION.md`、`CHARACTER_DESIGN_SPEC.md`、`WORLD_ART_DIRECTION.md`、`UI_DESIGN_SYSTEM.md`、`RESPONSIVE_DESIGN_SPEC.md`。
- 培培、小黑各一份透明全身母版；每个角色注册 8 个动作语义槽位，并保留可替换逐动作素材的接口。
- 8 个独立世界主视觉 + 8 个独立地图背景裁切；地图支持节点点击、缩放、拖拽和世界跳转。
- `PHASE4_ASSET_REGISTRY`、`PHASE4_CHARACTER_REGISTRY`、`PHASE4_WORLD_ART_REGISTRY`、Texture/Animation/Visual Slot 注册表。
- 首页改为冒险入口，主操作为“继续冒险”；桌面多栏和移动单栏分别布局，移动端使用纵向世界路线和底部导航。
- 图片加载失败时保留学习界面并显示素材回退提示，不影响课程数据。
- `tools/package_phase40.mjs` 支持生成自带 Node 的 Mac ARM64 与 Windows x64 离线包。

## 3. 真实验收证据

| 检查 | 结果 | 证据 |
|---|---|---|
| TypeScript | PASS | `npm run typecheck:phase2` |
| 视觉注册表 | PASS | `phase4_visual_registry.test.js`：4/4 |
| 全量 Vitest | PASS | 37 files / 188 tests |
| Vite 构建 | PASS | `npm run build:learner` |
| 工作区预构建浏览器 E2E | PASS | 33/33；无 pageerror、console error、资源请求失败 |
| 离线包浏览器 E2E | PASS | Mac 包 33/33 |
| 视口矩阵 | PASS | 1440×900、1280×800、1024×768、768×1024、390×844、360×800 均无横向溢出；8 World / 39 Node / 2 Character / 3 Map Control 均存在 |
| Mac 离线启动 | PASS | 自带 Node 启动、HTTP 200、身份头正确；停止后端口返回 000 |
| Windows 静态包 | PASS | PE `MZ`、BAT 全部 CRLF、无旧位图、runtime manifest 完整 |
| Windows 原生 GUI | NOT_VERIFIED | 当前 macOS 环境没有 Windows 原生运行器 |

构建仍有既有的 Pyodide Node 模块 externalize、Zod 注释和大 chunk warning；没有构建错误，也没有把 warning 当成 PASS。

## 4. 浏览器截图

- [桌面首页 1440×900](visual/desktop-home-1440.png)
- [桌面世界地图 1440](visual/desktop-world-map-1440.png)
- [桌面课程页 1440](visual/desktop-course-1440.png)
- [桌面 Python Lab 1440](visual/desktop-python-lab-1440.png)
- [移动首页 390×844](visual/mobile-home-390.png)
- [移动世界地图 390](visual/mobile-map-390.png)
- [移动课程页 390](visual/mobile-course-390.png)

## 5. 离线包与 SHA256

- [Mac ARM64 ZIP](/Users/mac/Desktop/Agent新手村-Mac-ARM64.zip)<br>
  `3021bb78fc5a7d96f97380fa75a0f0df5442723c4360cff5b336934e06fa299a`
- [Windows x64 ZIP](/Users/mac/Desktop/Agent新手村-Windows-x64.zip)<br>
  `14ecb6724fa6e5a9c64264534ef1ecc6c0781c80ef253d6202f0ce77a9353701`

包内运行时：

```ini
MAC_NODE_SHA256=01664f317e265db40aafb46abcc7c3800fda6f315a07349219d9041da0722e8b
WINDOWS_NODE_SHA256=833569f1bb586ea2e7547383f02b5f1fc3fb70fd9204399c40625603c3794588
```

## 6. 截图 SHA256

```text
desktop-course-1440.png 79b8ec61cab1afc9f85127feb235bde2c2b14718552117ddb3b5b3481c5a943c
desktop-home-1440.png f95223fa8916d753e748c2bd0b9e51ce0b20831493eadfbc2a9b640d55b0b7f8
desktop-python-lab-1440.png a0cb3de8f2a63c0b78f1171469d1ccb4e0f6d71abb82557aa222f9e253d2bd00
desktop-world-map-1440.png a202896c8ad8a3d14302dc6feed7b6e5575c22affd461dc72d27c2e26a456a47
mobile-course-390.png 79ff2af91394ce9b2eaef23f202a243da2785d158f2f1019a077ad1ca2acd2f4
mobile-home-390.png 3b38d678e756c2e489d3d6465ef320af985f3a133838f6c115fa8a17f5002f97
mobile-map-390.png 4d943c7120520cfaed11211c2c571a2fa0b9177da57ffe64481fcf062bd64150
```

## 7. 保留项

- Windows 原生启动与 GUI 回归需要在 Windows 机器上执行，当前不虚构为已通过。
- 角色动作目前是“全身母版 + 动作语义注册 + CSS 低幅运动”；后续若需要逐动作帧动画，只替换 Asset Registry，不改变课程和业务接口。
- 当前分支未推送远端；原有 Phase 1、1.5、1.5.1、1.5.2、1.5.3 与历史报告目录均保留。

等待产品负责人审阅视觉方向和 Windows 原生验收安排；本轮不自动进入下一 Phase。
