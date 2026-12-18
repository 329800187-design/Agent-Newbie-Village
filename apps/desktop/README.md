# Agent 新手村 3.0.4 最终体验版

桌面壳复用现有 `dist/learner`、课程 Runtime 和本地静态服务，不创建第二套学习引擎。

## 安全边界

- Renderer 不启用 Node 集成。
- Preload 只暴露应用信息、用户主动选择的文件/目录、保存文件、通知、窗口状态和退出 API。
- 本地服务只绑定 `127.0.0.1`，默认端口 4173；端口冲突直接提示，不静默换到新的存档 Origin。
- 未经用户文件选择，不读取任意文件路径；不读取 Chrome/Safari 配置目录。
- 本地服务由 Electron 主进程启动并在退出时回收。

## 开发运行

```bash
npm run build:learner
npm run desktop:dev
```

开发模式使用 Electron 的 `ELECTRON_RUN_AS_NODE=1` 启动现有 `tools/serve-dist.mjs`。普通用户不需要执行这些命令，安装包会直接启动应用窗口。

## 构建交付物

```bash
# macOS Apple Silicon：DMG + 未签名 .app 目录
CSC_IDENTITY_AUTO_DISCOVERY=false npm run build:desktop:mac

# Windows x64：NSIS 安装程序 + ZIP
CSC_IDENTITY_AUTO_DISCOVERY=false npm run build:desktop:win
```

构建脚本明确固定 macOS `arm64` 和 Windows `x64`。没有证书时，构建仍会生成可测试包，但不会伪造 Apple 公证或 Windows 代码签名。

3.0.4 继承 Phase 5.1 的世界地图、角色和动效，并把课程页面落实为“为什么 → 日常例子 → 最小示例 → 一次动作 → 真实运行 → 失败解释 → 修复 → 独立迁移”的教学闭环。每个 Unit 都有完全跟随、引导练习和独立挑战三种模式；独立挑战要求新的输入场景、运行收据、Trace 和 Artifact，不能用完成勾选代替运行。词典新增 18 项现代 AI 应用能力覆盖，统一工作台新增 API、结构化输出、模型配置和本地检索实践。最终体验版继续把 Agent Studio、Workflow Studio、三个作品和保存恢复显示为可观察闭环；动态模型连接仍是可选项，本地教学模拟不会伪装成远程调用。桌面版把 `SaveRepository` 和 IndexedDB 作为唯一学习状态来源；每次 canonical save 成功后，Preload 通过受控 IPC 将带 Hash 的完整产品备份原子写入 `userData/backups/latest.json`。设置页可以打开备份目录，手动导出/验证/恢复仍然走原有的 Hash 校验和补偿回滚流程。

首次学习建议：先看“第一次学习”卡片，点击“下一步”推进一个动作；进入当前任务后使用基础表单，不需要安装 Python、Node.js、Git 或 VS Code。出现 FAILED 时先读“发生在哪里 / 为什么 / 检查什么 / 最小修改”，再点击“重新尝试”。
