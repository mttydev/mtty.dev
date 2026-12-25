---
title: Beginner's Handbook
description: Go from zero to a full AI workspace in 5 minutes — covering MiaoDesktop, mtty Terminal, miao CLI, wallet/BYOK model setup, and MiaoRemote mobile control.
sidebar:
  order: 0
---

:::tip[New to AI coding tools or the terminal?]
You don't need to memorize shell commands to get started. If you prefer a visual interface, **installing MiaoDesktop alone is enough**; if you live in the terminal or run multiple agents side by side, pair **mtty + miao CLI** with **MiaoRemote** on your phone in five minutes.
:::

## 0. Pick Your Entry Point in 30 Seconds

The ecosystem has four pieces that work great alone or together:

| App | What it is | Best for | Platforms |
|---|---|---|---|
| **[MiaoDesktop](/desktop/)** | Native three-pane AI studio (task sidebar & external memory sync, streaming approvals, live steps, Git diffs, native PDF/Office preview, and sandboxed widgets) | **First-time users** who want a point-and-click studio with zero CLI setup | macOS / Windows |
| **[mtty](/mtty/)** | GPU-accelerated AI-native terminal and editor with multi-pane splits, Git workflows, checkpoints, and built-in Remote Control | Developers working in the terminal or running multiple agents at once | macOS / Windows / Linux |
| **[miao CLI](/miao/)** | Single-binary Rust coding agent with millisecond startup for reading/editing files, running commands, and driving long tasks | Terminal workflows and headless SSH servers | macOS / Windows / Linux |
| **[MiaoRemote](/remote/)** | Mobile companion & remote console: chat directly on-device or remotely control `miao`, `agy`, `Claude Code`, and `Codex` on your computer | Monitoring long runs, approving actions, and sending files on the go | iOS (TestFlight) / Android (APK) |

**Recommended starting setups**:
- **Visual / beginner friendly**: install **MiaoDesktop** first; add **MiaoRemote** when you want mobile monitoring.
- **Terminal / multi-agent power users**: install **mtty + miao CLI**, then pair **MiaoRemote**.

---

## Step 1: Download & Install

Open the **[Official Download Center](/downloads/)** — it detects your OS automatically and streams verified installers over HTTPS with `SHA-256` checksums or Minisign signatures.

### Path A: Install MiaoDesktop (Easiest for Beginners)

- **macOS**:
  - Check Apple menu → **About This Mac**:
    - Apple Silicon (M1–M4) → **`miao-desktop-macos-arm64.dmg`**
    - Intel → **`miao-desktop-macos-x64.dmg`**
  - Open the `.dmg` and drag **MiaoDesktop** into **Applications**. The native Rust engine is bundled — no Node or separate CLI install needed.
- **Windows**:
  - Download the installer **`miao-desktop-windows-x64-setup.exe`** (or portable **`miao-desktop-windows-x64-portable.zip`**).
  - If Windows SmartScreen appears, click **More info → Run anyway** (details in [Windows downloads](/docs/about/windows-downloads/)).

### Path B: Install mtty Terminal + miao CLI (For Terminal Workflows)

#### 1. Install mtty Terminal
Grab the latest package from the **[Download Center](/downloads/#mtty)**:
- **Windows**: run the `.msi` installer (adds `mtty-cli` to `PATH` automatically) or extract the `.zip`.
- **macOS**: download `mtty-macos-arm64.zip` (Apple Silicon) or `mtty-macos-x86_64.zip` (Intel), unzip, and drag `mtty.app` to **Applications**.
- **Linux**: install `.deb` (`sudo apt install ./mtty_*.deb`) on Ubuntu/Debian, or run the `.AppImage` on other distros.

#### 2. Install miao CLI
Open **mtty** (or your preferred shell) and run the one-line installer:

```bash
# macOS / Linux
curl -fsSL https://mtty.dev/miao/install | bash
```

```powershell
# Windows (PowerShell)
irm https://mtty.dev/miao/install.ps1 | iex
```

:::note[Open a fresh tab after installing]
The installer places `miao` in `~/.miao/bin/` and updates your `PATH`. If `miao` isn't found right away, open a new tab or restart your terminal. Update anytime with `miao upgrade`.
:::

### Path C: Install MiaoRemote on Your Phone (Optional)

- **Android**: download **`miao-android.apk`** directly from the **[Download Center](/downloads/#remote)**.
- **iOS**: install via Apple **TestFlight** beta invite, then sign in with the same GitHub account used on your computer.

---

## Step 2: Connect AI Models

Pick whichever fits you best — you can also combine both:

### Option 1: Official Account Wallet (Fastest Zero-Config Setup)

1. Click **Sign in with GitHub** on the **[Account page](/account/)**, inside **MiaoDesktop (Providers & Models)**, or in **mtty**'s top-right bar.
2. Add pay-as-you-go balance on the **[Top-up page](/account/topup/)** (WeChat Pay / Alipay; balance never expires, with cumulative tier discounts and live peak/off-peak rate indicators).
3. Sync once inside MiaoDesktop or mtty and start chatting immediately — no separate vendor keys required.

### Option 2: Bring Your Own API Key or Subscription (BYOK)

Supports OpenAI (including ChatGPT OAuth sign-in), Anthropic, DeepSeek, Volcengine, Google Gemini, OpenRouter, and any custom OpenAI- or Anthropic-compatible endpoint:

- **In MiaoDesktop**: open **Providers & Models** in the top bar to enable built-in providers or add a custom API endpoint.
- **In miao CLI**:
  - **Interactive (easiest)**: `cd` into your project, run `miao`, and type `/accounts`.
  - **Command line**:
    ```bash
    miao auth login <provider> <api-key>
    miao models    # verify available models
    miao           # start chatting
    ```

---

## Step 3: Run Your First Task

### Getting started in MiaoDesktop
1. Pick any local project folder from the titlebar workspace switcher (each folder keeps its own task list, SQLite history, and Git branch state).
2. Ask in plain language, for example:
   > "Inspect this folder and write a clear README explaining how the project is organized."
3. Paste or drag screenshots directly into the composer, type **`@`** to reference workspace files or previous sessions, toggle **Build / Plan** mode and **Ask / Auto** guardrails, and inspect live Steps, unified Git diffs, and native PDF/Office previews on the right.

### Essential Slash Commands (MiaoDesktop & miao CLI)

Type `/` in the composer to open command autocomplete:

| Command | What it does | Where |
|---|---|---|
| `/new` | Start a fresh task session | Desktop / CLI |
| `/resume [query or id]` | Open the session picker to resume past work, or **jump straight in** when given a unique session ID, prefix, or title | Desktop / CLI |
| `/compact` | Compact long conversation history to save context window | Desktop / CLI |
| `/clear` | Clear the active conversation context | Desktop / CLI |
| `/fork` | Fork the current conversation into an independent branch | Desktop / CLI |
| `/plan` / `/build` | Switch between read-only Plan mode and Build execution mode | Desktop |
| `/create <idea>` | Generate a sandboxed workspace widget from natural language | Desktop |
| `/model` / `/accounts` | Switch active model / manage provider credentials | CLI |
| `/goal <objective>` | Start an autonomous multi-turn Goal loop | CLI |
| `/status` / `/context` | Inspect session status, turn costs, and context occupancy | CLI |

---

## Step 4: Connect Your Phone in 3 Steps

Stay connected to your computer over Wi-Fi or 5G — end-to-end encrypted, with your source code and files staying on your machine.

### 1. Enable Remote Control on your phone
1. Open **MiaoRemote** and open the left sidebar.
2. Toggle **Remote Control** on at the bottom and sign in with your **GitHub account**.

### 2. Sign in on your computer with the same GitHub account
Choose any host mode:
- **In mtty (recommended — controls `miao`, `agy`, `Claude Code`, and `Codex` panes together)**: click **Remote Control** in the top-right bar and sign in with the **same GitHub account**.
- **In miao CLI**: run `/login` followed by `/remote-control`.
- **Headless Linux server**: run `miao serve --remote-host` inside `tmux` or `systemd`.

### 3. Tap your online host to jump right in
Once your computer appears with a green dot in the mobile sidebar, tap any terminal or session to monitor and drive it live.

### Everyday Mobile Actions

| Task | How to do it |
|---|---|
| **Open a new terminal tab on your computer** | Sidebar → tap **`+`** next to your host → pick a drive & folder (supports hidden dirs, `< / >` history, and search) → tap **Confirm**. |
| **Switch Agent, Model, or reasoning effort** | Tap the **model pill** beside the input bar or **`…` → Agent / Model**; detects `miao`, `agy`, `Claude Code`, and `Codex` automatically. |
| **Inspect quota & usage** | Send **`/usage`** (or `/quota`, `/status`, `/context`, `/cost`) for native progress cards and reset countdowns. |
| **Send photos, videos, or large files** | Tap **`+`** in the bottom-left to upload files up to **2 GB** (automatically uses fast LAN direct transfer on the same Wi-Fi). |
| **Steer, queue, or stop a running turn** | Tap **send-now** to steer immediately, enable **Queue** to run after the current turn, or tap **Stop** to cancel anytime. |
| **Voice input & on-device chat** | Tap the microphone for speech-to-text, or configure a provider under **Providers & Models** to chat directly without a computer. |

---

## Step 5: Quick Troubleshooting

- **Host doesn't appear or shows offline**: verify both devices use the **same GitHub account**, keep your computer awake with `mtty` Remote Control (`ON`) or `miao serve --remote-host` running, and long-press the Remote Control bar on mobile → **Refresh computers**.
- **Windows SmartScreen warning**: click **More info → Run anyway** (preview builds are not yet commercially code-signed; see [Windows downloads](/docs/about/windows-downloads/)).
- **`miao` command not found after install**: open a new terminal tab so `PATH` reloads, and verify `~/.miao/bin` (Windows: `%USERPROFILE%\.miao\bin`) is in `PATH`.
- **Drive browser shows incomplete drives or outdated host**: update `mtty` from the **[Download Center](/downloads/)** and run `miao upgrade` on your computer, then restart Remote Control.
- **Ready to go deeper?** Explore [MiaoDesktop](/desktop/), [mtty shortcuts](/docs/mtty/shortcuts/) & [config](/docs/mtty/config/), and the full [miao Guide](/docs/miao/guide/) & [FAQ](/docs/miao/faq/).
