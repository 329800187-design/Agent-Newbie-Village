# Agent 新手村离线包第三方声明

本交付包只携带运行所需的本地资源，不从 CDN、模型服务或 Python 包索引下载内容。

| 组件 | 版本 / 用途 | 许可证与上游来源 |
| --- | --- | --- |
| Node.js | 26.15.0，随包启动运行时 | MIT；[Node.js v26.15.0 LICENSE](https://github.com/nodejs/node/blob/v26.15.0/LICENSE) |
| Pyodide | npm package 314.0.8，浏览器 Python/WASM 运行时 | MPL-2.0；[Pyodide LICENSE](https://github.com/pyodide/pyodide/blob/main/LICENSE) |
| Python Standard Library | 随 Pyodide `python_stdlib.zip`，仅使用标准库教学能力 | PSF License 2.0；[Python license](https://docs.python.org/3/license.html) |

`LICENSES/` 中保留本交付所需的许可证文本/来源说明。Pyodide 的可用 Python 能力不等于已经离线安装 pandas、numpy 或其他第三方 Wheel；本包不包含这些 Wheel，也不会静默联网安装。
