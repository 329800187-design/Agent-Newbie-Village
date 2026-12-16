# Phase 4.0.1 交付清单

```ini
PHASE=4.0.1
BRANCH=restart-2026/phase4.0.1-game-art-completion
PACKAGED_SOURCE_COMMIT=7f7b305351d1637f1d092ad7d9d47114da329a2c
PACKAGE_STATUS=GENERATED_AND_VERIFIED
FORMAL_RELEASE=NO
MAIN_PUSHED=NO
ONLINE_RELEASE_DOWNLOADED=NO
WINDOWS_NATIVE_UAT=NOT_VERIFIED
```

## ZIP

| 平台 | 文件 | 字节数 | SHA256 | 验证 |
|---|---|---:|---|---|
| Mac ARM64 | [Agent新手村-Mac-ARM64.zip](/Users/mac/Desktop/Agent新手村-Phase4.0.1-可体验版/Agent新手村-Mac-ARM64.zip) | 116,574,409 | `6aed73dfe5de3e5fcd5010c280cf80fcb5bd2fc9893579189c1aabbf2cb20f8e` | 包内 Node 启动、HTTP 200、39/39 视觉 E2E |
| Windows x64 | [Agent新手村-Windows-x64.zip](/Users/mac/Desktop/Agent新手村-Phase4.0.1-可体验版/Agent新手村-Windows-x64.zip) | 110,430,716 | `bd6ac14853236cc660d83512c79f0253f33d9c650402142b6b22d94fa8e2bf24` | PE/CRLF/Manifest 静态检查；原生 GUI 未验证 |

机器生成的清单位于 `/Users/mac/Desktop/Agent新手村-Phase4.0.1-可体验版/DELIVERY_MANIFEST.json`，其 SHA256 为：

```text
4f133a83e2cce92e463774dfb89d03d6f4e835a7e0846899fb61f9157b869d5d  DELIVERY_MANIFEST.json
```

## 包内运行时

```ini
NODE_VERSION=v26.15.0
MAC_RUNTIME_SHA256=01664f317e265db40aafb46abcc7c3800fda6f315a07349219d9041da0722e8b
WINDOWS_RUNTIME_SHA256=833569f1bb586ea2e7547383f02b5f1fc3fb70fd9204399c40625603c3794588
PYODIDE_VERSION=314.0.8
SYSTEM_NODE_DEPENDENCY=NONE
NO_EXTERNAL_CDN=YES
NO_PAID_API=YES
```

## 交付内容

- 16 个角色动作 PNG：培培 8 个、小黑 8 个。
- 8 个独立 Boss PNG。
- 24 个世界场景组件 PNG。
- 8 个世界主视觉、8 个地图背景和自动资产元数据。
- 连续世界地图、39 个 Unit 节点、世界解锁/进度状态、拖动/缩放/跳转。
- 首页、课程、Lab、错误反馈、成功反馈和成就页集成。
- Mac/Windows 自带 Node 离线启动器、停止器、运行时清单和第三方声明。

源代码完整变更清单见 [git-state.txt](evidence/git-state.txt)，真实产品截图及 SHA256 见 [PHASE4_0_1_FINAL_REPORT.md](PHASE4_0_1_FINAL_REPORT.md)。

