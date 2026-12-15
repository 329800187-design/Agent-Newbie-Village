# Phase 3.2 Delivery Manifest

```ini
PACKAGE=agent-newbie-village-phase3.2-candidate.zip
ROOT=Agent-Newbie-Village
ENTRY=dist/learner/index.html
DEFAULT_PRODUCT=PHASE32
LEGACY_PRODUCT=shell=phase2
NODE_POLICY=>=22.12.0 <27
NETWORK_INSTALL=NO
REAL_PROVIDER=NO
REAL_USER_DATA=NO
FORMAL_RELEASE=NO
```

## Included

- 完整工程源码：`apps/`、`packages/`、`tests/`、`tools/`、`docs/`、`README.md`、package manifest 和 lockfile。
- 当前构建对应的 `dist/learner/` 预构建产品。
- macOS `tools/start.command`、Windows `tools/start.bat`、环境检查与离线静态服务。
- `reports/restart-2026-phase3.2/` 主报告、课程矩阵、机器检查摘要、浏览器截图、测试摘要和 SHA256 清单。
- `.nvmrc`、`.node-version` 和 `.github/workflows/phase32-ci.yml`。

## Excluded

`node_modules/`、`.git/`、`.vite/`、`.runtime/`、浏览器缓存、临时文件、凭据、Cookie、Token、API Key 和线上 Release 实体。

## Hash scope

`DELIVERY_MANIFEST.sha256` 对 ZIP 内交付文件计算 SHA256；它排除自身和 ZIP 外部的 archive checksum 文件，避免自引用。ZIP 本身的 SHA256 记录在交付目录旁的 `agent-newbie-village-phase3.2-candidate.zip.sha256`，最终以该文件为准。

