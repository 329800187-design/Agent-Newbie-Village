# Phase 3.1 交付清单

```ini
TASK=Agent Newbie Village Phase 3.1
BRANCH=restart-2026/phase3.1-core-completion
BASELINE_HEAD=fec6779e505b2d10a5b3242824a8be92a5f747df
ZIP=agent-newbie-village-phase3.1.zip
ZIP_HASH_FILE=DELIVERY_MANIFEST.sha256
HASH_ALGORITHM=SHA256
NODE_MODULES_INCLUDED=NO
DIST_LEARNER_INCLUDED=YES
REAL_PROVIDER_USED=NO
ONLINE_RELEASE_DOWNLOADED=NO
MAIN_PUSHED=NO
FORMAL_RELEASE=NO
```

## 包含范围

- `apps/learner/`、`packages/`、`tests/`、`tools/` 和课程/资产元数据。
- `dist/learner/` 预构建离线包及本地 Pyodide 运行时文件。
- Phase 3.1 主报告、课程矩阵、机器证据和 Superpowers 规格/计划。
- `package.json` 与 `package-lock.json`；不包含 `node_modules`、凭据、临时浏览器输出或 ZIP 自身。

## 启动

1. 有本地依赖时执行 `tools/start.command` 或 `tools/start.bat`，脚本会进行环境检查、健康检查和浏览器打开。
2. 无 `node_modules` 时，解压包并在满足 Node 20.19–20.x 的机器执行同一启动器；脚本会回退到 `tools/serve-dist.mjs` 服务 `dist/learner`。
3. 若 Node 版本不满足，启动器必须 fail-closed，并在日志中显示具体版本要求。

ZIP 容器 SHA256、文件 SHA256、当前 Git 状态和排除项见同目录 `DELIVERY_MANIFEST.sha256`。
