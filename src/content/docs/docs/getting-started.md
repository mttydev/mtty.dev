---
title: Beginner's Handbook
description: A plain-language, step-by-step starter guide — from downloading MiaoDesktop all the way through finishing GitHub sign-in and sending your first message in 3 minutes.
sidebar:
  order: 0
---

:::tip[First time here? Zero command-line experience needed]
Follow these **3 simple steps** (about **3 minutes**):
**1. Download & install MiaoDesktop → 2. Complete GitHub sign-in & authorization → 3. Send your first message.**
:::

---

## Before You Start: Need a GitHub Account? (1 Minute, Free)

> Already have a GitHub account? **Skip straight to Step 1.**

You'll use one free GitHub account across Desktop, Web, and Mobile:

1. Open **[github.com](https://github.com)** and click **Sign up** in the top-right corner.
2. Enter your email, choose a password and username, and type in the verification code sent to your inbox.
3. Keep your email/username and password handy for Step 2 below.

---

## Step 1: Download & Install MiaoDesktop

Start with **MiaoDesktop** — it gives you a complete graphical studio with no terminal setup required.

Open the **[Official Download Center](/downloads/)**; it automatically detects your OS so you can click the matching download button right away:

### Windows
1. Download **`miao-desktop-windows-x64-setup.exe`** (installer).
2. Double-click the file and click **Next** through the installer.
3. **If a blue "Windows protected your PC" (SmartScreen) popup appears**:
   - This is expected for preview builds before commercial code signing.
   - Click **More info** → **Run anyway** ([details](/docs/about/windows-downloads/)).
4. Launch **MiaoDesktop** from your Desktop or Start menu.

### macOS
1. Check your Mac chip (Apple menu → **About This Mac**):
   - **Apple Silicon (M1–M4)** → download **`miao-desktop-macos-arm64.dmg`**
   - **Intel Mac** → download **`miao-desktop-macos-x64.dmg`**
2. Double-click the `.dmg`, drag **MiaoDesktop** into **Applications**, and open it from **Applications**.

---

## Step 2: Finish GitHub Sign-In (All the Way to Connected)

Follow all 6 mini-steps below until you see the connected confirmation in the app — don't close the app halfway:

### 1. Click "Sign in with GitHub"
In **MiaoDesktop**:
- Click **miao.biz Wallet** in the top bar (or open **Providers & Models** in the top-right and find the top **miao.biz Account** card).
- Click **GitHub Login**.

> Prefer signing in on the web first? Open the **[Account Portal](/account/)** and click **Continue with GitHub** — the GitHub authorization steps below are identical.

### 2. Wait for your browser to open
MiaoDesktop will show **Signing in via browser…** and automatically open a **GitHub sign-in page** in your default browser.

:::note[Keep MiaoDesktop open]
Leave MiaoDesktop running in the background so it can receive the sign-in confirmation automatically once you approve in the browser.
:::

### 3. Sign in to GitHub in your browser
- **Already signed in to GitHub in this browser?** You'll skip straight to step 4.
- **Not signed in yet?**
  1. Enter your **GitHub email (or username)** and **password**.
  2. Click the green **Sign in** button.
  3. If you have 2FA enabled on GitHub, enter your verification code when prompted.

### 4. Click the green "Authorize" button (First-time sign-in)
On your first sign-in, GitHub shows an **Authorize** confirmation screen asking permission to share your basic account identity (used only to identify your account — it never touches your repositories):

1. Scroll slightly down to the green **Authorize …** button.
2. Click the **green Authorize button**.

### 5. Wait for the automatic redirect back
After clicking Authorize, wait 1–3 seconds:
- **From MiaoDesktop**: your browser redirects to a local confirmation page saying **Sign-in succeeded — you can close this tab** (if the browser asks whether to open the app, click **Allow / Open**).
- **From the web**: your browser lands directly in the **[Account Portal](/account/)**, showing your GitHub username and wallet balance.

### 6. Return to MiaoDesktop and verify you're signed in
Switch back to **MiaoDesktop**. Your GitHub sign-in is **fully complete** when you see:
- The confirmation banner **miao.biz account linked — models ready**;
- Your account balance shown in the header or wallet card (e.g. `¥10.00` or `¥0.00`), with built-in models automatically configured — no manual API keys needed.

:::tip[Balance is ¥0.00?]
Click **Top up ↗** on the wallet card (or visit the **[Top-up page](/account/topup/)**). WeChat Pay and Alipay are supported, balance never expires, and clicking **Sync balance** back in MiaoDesktop updates your credit immediately.
:::

---

## Step 3: Send Your First Message

Now test that everything works:

1. Pick any local folder from MiaoDesktop's top bar (an empty test folder or Desktop works great).
2. Type in the bottom composer:
   > Hi! What can you help me do in this workspace?
3. Press Enter. Once the AI replies, **you're all set!**

Three handy shortcuts to remember (type `/` in the composer to see suggestions):
- **`/new`**: start a fresh conversation
- **`/resume`**: search and resume a previous session
- **`/compact`**: summarize a long conversation to save tokens

---

## Optional Next Steps: Terminal & Mobile Remote Control

You already have everything you need with MiaoDesktop. Whenever you also want a GPU terminal or phone remote control:

### 1. Pair MiaoRemote on Your Phone
1. **Install the mobile app**: grab **`miao-android.apk`** from the **[Download Center](/downloads/#remote)** on Android, or install via Apple TestFlight on iOS.
2. **Sign in with the same GitHub account**: open MiaoRemote → left sidebar → toggle **Remote Control** on at the bottom → complete the same GitHub sign-in + green **Authorize** flow above.
3. **Enable Remote Control on your computer**: install **[mtty Terminal](/downloads/#mtty)** → click **Remote Control** in the top-right → sign in with the **same GitHub account**.
4. **Control from anywhere**: once your computer shows a green dot in the mobile sidebar, tap it to monitor runs, approve actions, send files up to 2 GB, or open new terminal tabs.

### 2. Terminal Edition (mtty + miao CLI)
Install `mtty` from the **[Download Center](/downloads/#mtty)**, open it, and run:

```bash
# macOS / Linux
curl -fsSL https://mtty.dev/miao/install | bash
```

```powershell
# Windows (PowerShell)
irm https://mtty.dev/miao/install.ps1 | iex
```

Open a **fresh tab** and run `miao`.

### 3. Prefer Your Own API Keys?
Open **Providers & Models** in MiaoDesktop (or type `/accounts` in `miao` CLI) to add your own OpenAI, Anthropic, DeepSeek, Volcengine, or any custom compatible API key.

---

## Quick Troubleshooting

1. **Browser hangs or shows sign-in failed after clicking "GitHub Login"?**
   - Make sure `github.com` loads normally in your browser.
   - If an error appears, **do not refresh the old callback tab** — close it, go back to the app, and click **GitHub Login** again.
2. **Browser says sign-in succeeded, but MiaoDesktop still shows old status?**
   - Switch back to MiaoDesktop and click **Sync balance** on the wallet card.
3. **Windows SmartScreen warning when installing?**
   - Click **More info → Run anyway** (see [Windows downloads](/docs/about/windows-downloads/)).
4. **Phone doesn't see your computer or shows Offline?**
   - Check that both devices signed in with the **same GitHub account**, your computer isn't asleep, and `mtty` Remote Control is `ON`. Then long-press the Remote Control bar on mobile → **Refresh computers**.
5. **Want to explore more?**
   - [MiaoDesktop overview](/desktop/) · [Full miao Guide](/docs/miao/guide/) · [mtty Shortcuts](/docs/mtty/shortcuts/) · [FAQ](/docs/miao/faq/)
