---
title: "miao 使用指南"
sidebar:
  order: 2
---

:::note
miao 还在 1.0 之前，命令和配置偶有调整。这篇指南只留日常真用得上的内容：怎么装、怎么上手、怎么省钱控上下文，以及出问题怎么查。
:::

miao 是一个跑在终端里的开源 AI 代理（也带浏览器界面），改代码、跑测试、查资料、写文档都能在一个会话里顺手做完。MIT 开源，更多背景和对比见 [产品概览](https://github.com/mttydev/miao/blob/2f6034bf9fde67362210191d5266f17b3f90de26/README.zh.md) 和 [开源代理对比](/zh/docs/miao/comparison/)。

## 1. 安装与更新

支持 macOS、Linux 和 Windows。一行命令装好，默认放到 `~/.miao/bin/miao` 并写入 PATH（不想改 PATH 可加 `--no-modify-path`）：

```bash
# macOS / Linux
curl -fsSL https://mtty.dev/miao/install | bash

# 指定版本
curl -fsSL https://mtty.dev/miao/install | bash -s -- --version 0.5.29
```

```powershell
# Windows (PowerShell)
irm https://mtty.dev/miao/install.ps1 | iex
```

Windows 发布包目前还没有代码签名，手动从 [GitHub Releases](https://github.com/mttydev/miao/releases) 下载 `miao.exe` 直接打开时可能会弹 SmartScreen 提示，按 [Windows 下载安全说明](/zh/docs/about/windows-downloads/) 处理即可（如果杀毒软件报毒则不要放行）。

日常更新和卸载：

```bash
miao upgrade      # 手动升级到最新正式版，不会在后台静默更新
miao uninstall    # 卸载
```

升级不会中断已经开着的窗口，重开终端后生效。如果你同时折腾源码，正式版 `miao`、源码版 `miao-dev` 和本地编译版 `miao-preview` 可以共存，各自用独立数据库，但登录凭证和配置共享。

## 2. 三步上手

```bash
# 1. 配好账号或 API Key（也可以进界面后输 /accounts 完成 OAuth / 密钥登录）
miao auth login <provider> <api-key>

# 2. 看看有哪些可用模型
miao models

# 3. 切到项目目录启动
cd /path/to/project
miao
```

进去之后直接说人话就行，比如：「看看这个测试为什么挂了，用最小改动修好并跑一遍检查。」

如果想固定常用模型和权限，在 `~/.config/miao/miao.jsonc`（全局）或项目根目录 `.miao/miao.jsonc`（项目级）放一份配置：

```jsonc
{
  "$schema": "https://mtty.dev/miao/config.json",
  "model": "<provider>/<model>",
  "permission": { "*": "ask" },
  "lsp": true,
  "formatter": true,
}
```

## 3. 常用快捷键

默认前缀键是 `ctrl+x`，先按 `ctrl+x` 再按后面的键：

| 快捷键 | 作用 |
| --- | --- |
| `ctrl+p` | 打开命令面板 |
| `ctrl+x` `m` | 切换模型 |
| `ctrl+x` `l` | 切换历史会话 |
| `ctrl+x` `n` | 新开会话 |
| `ctrl+x` `b` | 显隐右侧边栏（子会话和窄终端默认隐藏） |
| `ctrl+x` `c` | 手动压缩上下文 |
| `ctrl+x` `g` | 查看时间线 |
| `ctrl+x` `t` | 切换主题 |
| `ctrl+x` `q` | 退出 |

在输入框里编辑时：

| 按键 | 作用 |
| --- | --- |
| `ctrl+j` | 换行不发送 |
| `ctrl+y` | 复制选区；没选中时复制上一条回复 |
| `ctrl+c` | 清空输入；输入框为空时退出 |
| `alt+a` / `alt+z` / `alt+.` | 全选 / 撤销 / 重做 |
| `shift+方向键` | 选中文本（配合 `ctrl` 按词选） |
| `tab` | 输入框为空时采纳灰色的下一步待办建议 |

按键都能在 `~/.config/miao/tui.json` 或 `miao.jsonc` 的 `keybinds` 里改。

## 4. 日常怎么用

### 换模型、跑单次任务、导出记录
- 会话里随时输入 `/model` 或按 `ctrl+x m` 换模型，每个代理会记住各自上次选的模型。
- 不想进交互界面时，用 `miao run "解释一下这个仓库的目录结构"` 跑完直接退出。
- `miao session list` 看历史会话，`miao export <sessionID>` 导出 JSONL 备份。
- 完整 CLI 和斜杠命令见 [命令大全](/zh/docs/miao/commands/)。

### 边跑边改要求
代理正在干活时，直接发新消息就行——miao 会先记下来，等这一步安全收尾后并进去，不会把跑到一半的调用硬掐断。比如刚让它修完 bug，顺手补一句「别改对外 API，修完顺便把单测跑了」。

如果需要把复杂排查拆出去，可以让它派子代理去查，细节留在子会话里，不把主窗口塞满。同项目下的会话也能用 `list_sessions` 和 `send_message` 互相发消息。

### 接入 MCP、LSP 和代码格式化
配在 `mcp.servers` 里的工具会自动暴露给模型（命名格式 `mcp__<server>__<tool>`）：

```jsonc
{
  "mcp": {
    "servers": {
      "fs": { "type": "local", "command": ["npx", "-y", "@modelcontextprotocol/server-filesystem", "."] },
      "remote": { "type": "remote", "url": "https://example.com/mcp" },
    },
  },
}
```

- **LSP**：配置里不写 `lsp` 默认是关的；写上 `"lsp": true` 后，读写文件会自动拉起语言服务器，改完代码把报错直接喂回给模型修，改配置不用重启。
- **格式化**：`"formatter": true` 会在改完文件后按后缀自动跑对应格式化工具。

### 控上下文、盯费用
想给长任务加上开销和上下文护栏，把这几项配进 `miao.jsonc`：

```jsonc
{
  "loop": { "enabled": true, "max_iterations": 25 },
  "cost": { "budget_usd": 5 },
  "compaction": { "prune": true },
  "tool_output": { "max_lines": 2000, "max_bytes": 51200 },
}
```

- **费用与预算**：侧栏每轮实时显示缓存命中率和估算花费（按模型单价算，最终以供应商账单为准；支持在 `providers` 里填人民币等本币单价，按币种分开记账）。设了 `budget` 后，用到 80% 提醒一次，到上限就在下一轮边界停下。
- **自动压缩与召回**：工具长输出默认会被裁剪，上下文快满前（默认 90%）会自动压缩摘要，尽量复用缓存前缀省钱；也可以用 `compaction.max_context`（支持 `"300K"`、`"50%"` 等写法，填 `0` 恢复默认）人为压小窗口。被压缩掉的原文仍留在本地磁盘里，代理需要细节时可以用 `recall` 搜索或 `history` 翻回来看。
- **长任务自动续跑**：打开 `loop.enabled` 后，只要待办清单还没勾完就会接着往下做；受最大轮数、费用预算和停滞检测（待办连续两轮没进展自动停）约束。

### 命令沙箱（按需开启）
macOS（seatbelt）和 Linux（Landlock）支持把 shell 命令关进系统沙箱，只允许写当前工作区和临时目录，Windows 暂不支持：

```jsonc
{ "sandbox": { "mode": "workspace-write", "network": true } }
```

写入越界时会拦下并提示所需路径，你批准后会自动重跑。也可以用环境变量 `MIAO_SANDBOX=1` / `MIAO_SANDBOX=0` 临时开关，平台细节见 [原生组件与沙箱范围](/zh/docs/miao/native-benchmarks/)。

## 5. 常用配置速查

合并优先级：**项目 `.miao/` > 用户 `~/.config/miao/` > 管理员目录**（环境变量 `MIAO_CONFIG` 可直接指定文件）。拿不准哪条配置生效时，跑 `miao debug config` 能看到每个字段的最终值和来源文件。

| 字段 | 用途 |
| --- | --- |
| `model` | 默认模型（`provider/model`） |
| `permission` | 工具与路径权限（`allow` / `ask` / `deny`，未命中默认 `ask`） |
| `lsp` / `formatter` | 语言服务器与代码格式化（`lsp` 省略即关闭） |
| `mcp` | 本地 stdio 或远程 HTTP 的 MCP 服务 |
| `budget` / `cost` | 金额、token、轮数或时长预算 |
| `compaction` / `cache` | 裁剪、压缩阈值、`max_context` 与缓存 TTL |
| `loop` | 长任务自动续跑与最大轮数 |
| `sandbox` | macOS / Linux 命令写入隔离 |
| `providers` / `agents` | 自定义供应商与专属代理 |
| `skills` / `commands` | 自定义技能与斜杠命令 |

## 6. 排障与日常维护

日志放在 `~/.local/share/miao/log/`。常用自检与数据库维护命令：

```bash
miao doctor                    # 检查环境、存储与版本
miao db path                   # 查看数据库位置
miao db stats                  # 看表占用，排查数据库膨胀
miao db vacuum --apply         # 回收空闲空间
miao db backup --to <path>     # 备份并校验数据库
```

最常见的两个小坑：
- **侧栏显示 “LSPs are disabled”**：配置里没写 `"lsp": true`。加上即可自动生效。
- **按 `ctrl+x b` 侧栏不出来**：子会话里侧栏固定隐藏；宽屏下才默认展开，窄终端需要手动切。

更多排障和配置问答见 [常见问题（FAQ）](/zh/docs/miao/faq/)。

## 7. 本地开发

```bash
bun install
bun run dev                                                 # 源码运行（等价 miao-dev）
bun --cwd packages/miao typecheck
bun --cwd packages/miao test
./script/install-local.sh --binary /path/to/prebuilt/miao   # 安装本地编译版
```

许可证为 MIT，详见 [LICENSE](https://github.com/mttydev/miao/blob/2f6034bf9fde67362210191d5266f17b3f90de26/LICENSE) 与 [项目来源与许可](/zh/docs/miao/attribution/)。

---

*Synced from [`mttydev/miao@2f6034b`](https://github.com/mttydev/miao/blob/2f6034bf9fde67362210191d5266f17b3f90de26/docs/guide.zh.md).*
