---
title: Beginner's Handbook
description: Start from zero with mtty, miao, and the mobile app — installation, model setup, remote control, and daily workflows.
sidebar:
  order: 0
---

:::tip[Brand new to terminals or AI coding agents?]
No jargon required. Follow these **5 steps** and in 5–10 minutes your computer and phone will be set up so you can chat with AI on your machine, edit files, and run tasks from anywhere.
:::

## 0. How the Three Pieces Fit Together

Think of the ecosystem as **Workbench + AI Assistant + Remote Control**:

| Product | What it is | Where it runs |
|---|---|---|
| **mtty** | Native AI-aware terminal & editor window (GPU-rendered, fast, with sidebar, editor, and Remote Control built in) | Your computer (Windows / macOS / Linux) |
| **miao** | Open-source AI agent in your terminal (reads/edits files, runs commands, researches, and shows token costs) | Your computer (type `miao` inside mtty) |
| **Mobile App** | On-the-go chat & remote control: chat directly with on-device API keys, or toggle Remote Control to drive `mtty`, `miao`, `agy`, `Claude Code`, or `Codex` on your computer | Your phone (iOS) |

> Already using **Antigravity (`agy`)**, **Claude Code**, or **Codex**? Run them inside `mtty` and control them from your phone too.

---

## Step 1: Install the mtty Terminal on Your Computer

Open **[GitHub Releases (latest)](https://github.com/mttydev/mtty/releases/latest)** and pick the package for your OS:

### Windows
1. Download the **`.msi`** installer under `Assets` (e.g. `mtty-x.x.x-x86_64.msi`).
2. Double-click to install. If Windows shows **Windows protected your PC (SmartScreen)**, click **More info** → **Run anyway** (details in [Windows downloads](/docs/about/windows-downloads/)).
3. Launch **mtty** from the Start menu. The MSI automatically adds `mtty-cli` to `PATH`.

### macOS
1. Check your Mac chip (Apple menu → **About This Mac**):
   - **Apple Silicon (M1–M4)** → download **`arm64.zip`**
   - **Intel** → download **`x86_64.zip`**
2. Unzip and drag **`mtty.app`** into **Applications**, then open it.

### Linux
- **Ubuntu / Debian**: download `.deb` and run `sudo apt install ./mtty_*.deb`.
- **Other distros**: download `.AppImage`, run `chmod +x mtty-*.AppImage`, and launch it.

---

## Step 2: Install the miao AI Agent

Open **mtty**, paste the single line for your OS, and press Enter:

### macOS / Linux
```bash
curl -fsSL https://mtty.dev/miao/install | bash
```

### Windows (PowerShell)
```powershell
irm https://mtty.dev/miao/install.ps1 | iex
```

:::note[Open a fresh tab after installing]
The installer places `miao` in `~/.miao/bin/` and updates your `PATH`. If `miao` isn't recognized immediately, open a new tab or restart mtty.
:::

### Connect Your First AI Model
Pick either option:

- **Option A (interactive, easiest)**:
  1. Move into your project folder (e.g. `cd ~/Desktop`) and run `miao`.
  2. Type `/accounts` and follow the prompts to sign in or paste your API key.
- **Option B (CLI)**:
  ```bash
  miao auth login <provider> <api-key>
  miao models    # verify available models
  miao           # start chatting
  ```

Useful maintenance commands:
```bash
miao upgrade   # update to the latest release
miao --help    # view all commands
```

---

## Step 3: Connect Your Phone in 3 Steps

Control your running computer sessions over Wi-Fi or cellular — end-to-end encrypted, with your files staying on your machine.

1. **On your phone**: open the **Miao App** → open the left sidebar → toggle **Remote Control** on at the bottom → sign in with your **GitHub account**.
2. **On your computer**:
   - In **mtty**, click the **Remote Control** icon in the top-right corner and sign in with the **same GitHub account**; or
   - Inside **miao**, run `/login` followed by `/remote-control`.
3. **Start controlling**: your computer automatically appears in the phone sidebar with a green dot. Tap any open terminal or session to jump right in.

---

## Step 4: Everyday Mobile Features

| Task | How to do it |
|---|---|
| **Open a new terminal tab on your computer** | Open the sidebar → tap **`+`** next to your computer → browse drives & folders in the Files-style picker (including hidden folders like `.local`, `< / >` back/forward history, and search) → tap **Confirm** in the top-right. |
| **Check or switch Agent / Model** | Tap the **model pill** on the right side of the input bar, or tap **`…` → Agent / Model** in the top-right. Automatically detects whether you're running `miao`, `Antigravity (agy)`, `Claude Code`, or `Codex`, shows the active model, and lets you switch models and reasoning effort. |
| **Inspect quota & usage** | Send **`/usage`** (also `/quota`, `/status`, `/context`, `/cost`) to pop up native progress cards with remaining quota and reset countdowns. |
| **Send photos, videos, or large files** | Tap **`+`** in the bottom-left of the composer to upload photos, videos, or files up to **2 GB** (automatically uses fast LAN direct transfer on the same Wi-Fi). |
| **Send immediately or stop a run** | While the agent is running, tap the top-right **blue send-now icon** (`Alt+M` semantics) to steer/send immediately, tap the bottom-right **blue stop button** to cancel, or toggle **Queue** to send after the current turn. |
| **Voice input & local chat** | Tap the microphone icon for speech-to-text, or configure an API key under **Providers & Models** to chat directly on-device without a computer. |

---

## Step 5: Quick Troubleshooting

- **Computer doesn't appear or shows offline**: ensure both devices use the **same GitHub account**, keep `mtty` running with Remote Control enabled, and long-press the Remote Control bar on your phone to **Refresh computers**.
- **Folder browser only shows one drive or says host is outdated**: update `mtty` to the latest release and run `miao upgrade` on that computer, then restart the remote host.
- **Windows SmartScreen warning**: click **More info → Run anyway** (see [Windows downloads](/docs/about/windows-downloads/)).
- **`miao` command not found**: open a fresh terminal tab so the updated `PATH` loads.

Ready to go deeper? Explore [mtty shortcuts](/docs/mtty/shortcuts/), [mtty configuration](/docs/mtty/config/), [miao full guide](/docs/miao/guide/), and [FAQ](/docs/miao/faq/).
