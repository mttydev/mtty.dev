---
title: 新手完全上手手册
description: 零基础 5 分钟上手全套生态：从 MiaoDesktop 桌面工作台、mtty 终端与 miao CLI 到账号钱包配置和手机远程控制。
sidebar:
  order: 0
---

:::tip[第一次接触 AI 编程工具或命令行？]
完全不需要懂终端命令。如果你偏好图形界面，**只装一个 MiaoDesktop 就能立刻开始**；如果你习惯在终端里同时跑多个 AI 智能体，再配上 **mtty + miao CLI** 和 **手机端 MiaoRemote**，5 分钟就能搭好一整套跨设备 AI 工作台。
:::

## 0. 30 秒选对你的入口

整套生态由 4 个组件组成，各自独立又无缝互通，你可以按自己的使用习惯只装需要的部分：

| 组件 | 它是什么 | 适合谁 | 支持平台 |
|---|---|---|---|
| **[MiaoDesktop](/zh/desktop/)** | 原生桌面 AI 工作台（三栏布局：左侧任务分组与记忆同步、中间对话与权限审批卡片、右侧步骤/Git Diff/原生 PDF 与 Office 预览/沙箱小工具） | **新手首选**，不想折腾命令行、打开即用 | macOS / Windows |
| **[mtty](/zh/mtty/)** | GPU 加速 AI 原生终端与内置编辑器（支持多标签分屏、Git 工作流、检查点与一键远程控制） | 习惯命令行、或同时跑多个 Agent 的开发者 | macOS / Windows / Linux |
| **[miao CLI](/zh/miao/)** | 纯 Rust 单文件终端 AI 智能体，毫秒级启动，会读写文件、执行命令、跑测试和长任务 | 在终端或 SSH 服务器里直接使用 AI | macOS / Windows / Linux |
| **[MiaoRemote](/zh/remote/)** | 手机端随身 AI 与远程控制台：离线可直连模型聊天，开启远控后可随时操控电脑上的 `miao`、`agy`、`Claude Code`、`Codex` | 外出时需要随时看进度、批权限、传文件 | iOS（TestFlight）/ Android（APK） |

**推荐组合**：
- **零基础 / 图形界面优先**：直接安装 **MiaoDesktop**；需要手机随时看进度再装 **MiaoRemote**。
- **开发者 / 终端重度用户**：安装 **mtty + miao CLI**，并开启 **MiaoRemote** 手机远控。

---

## 第一步：下载与安装

打开 **[官方下载中心](/zh/downloads/)**，页面会自动识别你的操作系统，支持 HTTPS 直连下载，每个安装包均附带 `SHA-256` 校验值或 Minisign 签名。

### 路线 A：安装 MiaoDesktop（新手推荐）

- **macOS**：
  - 点击屏幕左上角苹果图标 →「关于本机」确认芯片类型：
    - Apple Silicon（M1–M4）→ 下载 **`miao-desktop-macos-arm64.dmg`**
    - Intel 芯片 → 下载 **`miao-desktop-macos-x64.dmg`**
  - 双击 `.dmg`，把 **MiaoDesktop** 拖进「应用程序（Applications）」即可启动（已内置 Rust 引擎，无需单独安装 Node 或命令行工具）。
- **Windows**：
  - 推荐下载安装版 **`miao-desktop-windows-x64-setup.exe`**，也可下载免安装绿色版 **`miao-desktop-windows-x64-portable.zip`**。
  - 若弹出蓝色 **Windows 已保护你的电脑（SmartScreen）** 提示，点击 **「更多信息」→「仍要运行」**（原因见 [Windows 下载安全说明](/zh/docs/about/windows-downloads/)）。

### 路线 B：安装 mtty 终端与 miao CLI（开发者推荐）

#### 1. 安装 mtty 终端
在 **[官方下载中心](/zh/downloads/#mtty)** 下载对应平台的最新版本：
- **Windows**：下载 `.msi` 安装包双击安装（自动把 `mtty-cli` 加入 `PATH`），或使用 `.zip` 压缩包。
- **macOS**：Apple Silicon 下载 `mtty-macos-arm64.zip`，Intel 下载 `mtty-macos-x86_64.zip`，解压后把 `mtty.app` 拖进「应用程序」。
- **Linux**：Ubuntu / Debian 下载 `.deb` 执行 `sudo apt install ./mtty_*.deb`；其他发行版下载 `.AppImage` 赋权运行。

#### 2. 安装 miao CLI
打开 **mtty**（或系统终端），粘贴对应系统的一行安装命令回车即可：

```bash
# macOS / Linux
curl -fsSL https://mtty.dev/miao/install | bash
```

```powershell
# Windows (PowerShell)
irm https://mtty.dev/miao/install.ps1 | iex
```

:::note[安装后记得新开一个终端标签页]
安装脚本会把 `miao` 放到 `~/.miao/bin/` 并写入环境变量 `PATH`。如果马上输入 `miao` 提示找不到命令，**新开一个标签页或重启终端**即可生效。后续随时可执行 `miao upgrade` 一键更新。
:::

### 路线 C：安装手机端 MiaoRemote（可选）

- **Android**：在 **[官方下载中心](/zh/downloads/#remote)** 直接下载 **`miao-android.apk`** 安装。
- **iOS**：通过 Apple **TestFlight** 内测链接安装，安装后登录与电脑相同的 GitHub 账号即可自动配对。

---

## 第二步：接入 AI 模型

接入模型有两种方式，可以任选其一，也可以同时使用：

### 方式一：登录官方账号钱包（最省心，零门槛）

无需自己准备海外银行卡或到处申请 API Key，一个账号即可在桌面端、终端和手机端同步使用主流模型：

1. 在 **[账号中心](/zh/account/)**、**MiaoDesktop「服务商与模型」** 或 **mtty 右上角**点击 **「使用 GitHub 登录」**。
2. 前往 **[账户充值](/zh/account/topup/)**，支持**微信支付**与**支付宝**，余额永久有效（支持早鸟累计升档折扣，并在客户端内实时显示峰/谷时段计价状态）。
3. 在 MiaoDesktop 或 mtty 里点一次同步，模型列表与额度会自动写入本机配置，马上就能开始对话。

### 方式二：接入你自己的 API Key 或订阅账号（BYOK）

支持 OpenAI（含 ChatGPT OAuth 账号登录）、Anthropic、DeepSeek、火山引擎、Google Gemini、OpenRouter，以及任意 OpenAI / Anthropic 兼容自定义接口：

- **在 MiaoDesktop 中**：点击右上角 **「服务商与模型」**，选择服务商填入 API Key，或直接点击新增自定义 API（填写 Base URL、模型名与 Key）。
- **在 miao CLI 中**：
  - **交互式配置（推荐）**：进入你的项目目录运行 `miao`，输入 `/accounts` 按提示登录或粘贴 Key。
  - **命令行配置**：
    ```bash
    miao auth login <服务商名称> <你的API-Key>
    miao models    # 检查可用模型列表
    miao           # 启动对话
    ```

---

## 第三步：开始你的第一个任务

### 在 MiaoDesktop 中快速上手
1. 在顶部栏点击选择你要工作的**本地文件夹**（每个文件夹拥有独立的会话历史与 Git 状态）。
2. 直接用自然语言描述目标，例如：
   > 「先帮我梳理这个目录的结构，再写一份清晰的项目说明文档。」
3. 你可以直接**粘贴或拖拽截图**、输入 **`@`** 引用项目文件或历史会话、在底部切换 **Build / Plan** 模式与 **Ask / Auto** 权限护栏，并在右侧检视面板实时查看执行步骤、Git Diff、PDF/Office 文档预览与终端输出。

### 高频斜杠命令速查（MiaoDesktop & miao CLI）

在输入框以 `/` 开头即可唤出命令补全菜单：

| 命令 | 作用 | 适用端 |
|---|---|---|
| `/new` | 新建一个空白任务会话 | Desktop / CLI |
| `/resume [关键词或ID]` | 打开会话列表搜索恢复历史对话；带上会话 ID、前缀或唯一标题时**直接恢复** | Desktop / CLI |
| `/compact` | 压缩当前较长的对话上下文，节省 Token 并保持思路清晰 | Desktop / CLI |
| `/clear` | 清空当前会话上下文，重新开始 | Desktop / CLI |
| `/fork` | 从当前对话节点派生一个独立新分支，方便对比不同方案 | Desktop / CLI |
| `/plan` / `/build` | 在「只读规划模式」与「构建执行模式」之间切换 | Desktop |
| `/create <想法>` | 用自然语言生成一个沙箱工作区小工具 | Desktop |
| `/model` / `/accounts` | 切换当前模型 / 管理服务商与 API Key | CLI |
| `/goal <目标>` | 开启长任务目标模式，自主拆解并持续推进直到完成 | CLI |
| `/status` / `/context` | 查看当前会话状态、费用明细与上下文窗口占用 | CLI |

---

## 第四步：3 步连上手机端远程控制

开启远程控制后，无论你在通勤、外出还是切到 5G 流量，都可以用手机实时查看电脑上 AI 的进展、批准危险命令、发送文件，甚至在电脑上新开终端窗口。所有通信端到端加密，代码和文件始终留在你自己的电脑上。

### 1. 手机端开启远程控制
1. 打开手机上的 **MiaoRemote** App，打开**左侧边栏**。
2. 打开底部的 **「远程控制」** 开关，使用你的 **GitHub 账号**登录。

### 2. 电脑端登录同一个 GitHub 账号并共享
任选一种电脑端宿主持久方式：
- **通过 mtty（推荐，可同时操控 `miao`、`agy`、`Claude Code`、`Codex` 全部标签页）**：点击 mtty 窗口右上角 **「Remote Control」**，用**同一个 GitHub 账号**登录并开启。
- **通过 miao CLI**：在 `miao` 内依次运行 `/login` 与 `/remote-control`。
- **Linux / 无头服务器后台常驻**：在 `tmux` 或 `systemd` 中运行 `miao serve --remote-host`。

### 3. 看到绿点后即可远程操控
电脑出现在手机左侧边栏并亮起绿点后，点击任意终端或会话即可接管控制。

### 手机端高频操作速查

| 你想做什么 | 怎么操作 |
|---|---|
| **在电脑新开一个终端窗口** | 左侧边栏 → 点电脑名旁的 **`+`** → 在文件浏览器里选盘符和目录（支持隐藏文件夹、`< / >` 前进后退与搜索）→ 点右上角 **「确定」**。 |
| **切换 Agent / 模型与推理强度** | 点输入框右侧的 **模型按钮**，或右上角 **`…` →「Agent / 模型」**；自动识别 `miao`、`agy`、`Claude Code`、`Codex`。 |
| **查看剩余额度与用量** | 发送 **`/usage`**（也支持 `/quota`、`/status`、`/context`、`/cost`）弹出原生进度卡片与重置倒计时。 |
| **发照片、视频或大文件给电脑 AI** | 点输入框左下角 **`+`** 选择相册或文件（最大 **2 GB**，同局域网自动走高速直传）。 |
| **任务进行中插话、排队或立刻停止** | 点右上角 **立即发送** 插队引导、开启 **排队** 等待本轮结束后发送，或点 **停止按钮** 随时中断。 |
| **语音输入 & 离线直连聊天** | 点输入框麦克风直接语音转文字；不连电脑时也可在 **「服务商与模型」** 配置 Key 或使用钱包直接对话。 |

---

## 第五步：常见问题排查

### 1. 手机看不到电脑，或电脑一直显示「离线」？
- 确认电脑端和手机端登录的是**同一个 GitHub 账号**。
- 确认电脑未休眠，且 `mtty`（右上角远程控制为 `ON`）或 `miao serve --remote-host` 仍在运行。
- 在手机侧边栏长按底部的 **「远程控制」** 区域 → 点击 **「刷新电脑列表」**。

### 2. Windows 弹出「Windows 已保护你的电脑（SmartScreen）」？
- 预览版安装包尚未购买商业代码签名证书，属于正常安全提示。点击 **「更多信息」→「仍要运行」** 即可，详见 [Windows 下载安全说明](/zh/docs/about/windows-downloads/)。

### 3. 在终端输入 `miao` 提示找不到命令？
- 关闭当前标签页并**新开一个终端窗口**让新的 `PATH` 生效。
- 如仍提示找不到，请检查 `~/.miao/bin`（Windows 为 `%USERPROFILE%\.miao\bin`）是否已加入系统环境变量。

### 4. 点手机端 `+` 浏览电脑目录时盘符不全或提示版本过旧？
- 请从 **[官方下载中心](/zh/downloads/)** 更新电脑端 `mtty`，并在电脑终端运行 `miao upgrade` 升级 `miao` 后重启远程控制。

### 5. 下一步看哪里？
- **桌面工作台**：浏览 **[MiaoDesktop 介绍](/zh/desktop/)**。
- **mtty 终端进阶**：查看 [快捷键大全](/zh/docs/mtty/shortcuts/)、[配置文件](/zh/docs/mtty/config/)、[内置编辑器](/zh/docs/mtty/editor/)、[SSH 远程连接](/zh/docs/mtty/remote/)。
- **miao 智能体进阶**：查看 [完整使用指南](/zh/docs/miao/guide/)、[斜杠命令与快捷键](/zh/docs/miao/commands/)、[供应商与模型](/zh/docs/miao/providers/)、[常见问题 FAQ](/zh/docs/miao/faq/)。
