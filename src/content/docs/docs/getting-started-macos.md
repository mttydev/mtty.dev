---
title: Mac Beginner's Guide
description: A dedicated step-by-step guide for macOS (Apple Silicon & Intel) — install MiaoDesktop, complete GitHub sign-in all the way through, and send your first message.
sidebar:
  order: 2
---

:::tip[Made specifically for Mac (macOS) — zero command line needed]
Follow these **3 steps** (about **3 minutes**):
**1. Download & install → 2. Finish GitHub sign-in & authorization → 3. Send your first message.**
*(On Windows? Read the **[Windows Beginner's Guide](/docs/getting-started-windows/)** instead.)*
:::

---

## Before You Start: Need a GitHub Account? (1 Minute, Free)

> Already have a GitHub account? **Skip straight to Step 1.**

1. Open **[github.com](https://github.com)** and click **Sign up** in the top-right.
2. Enter your email, choose a password and username, and verify the code sent to your inbox.
3. Keep your email/username and password ready for Step 2.

---

## Step 1: Download & Install MiaoDesktop on Mac

### 1. Check your Mac chip (5 seconds)
Click the **🍎 Apple menu → About This Mac**:
- **Apple M1 / M2 / M3 / M4** → **Apple Silicon** (most recent Macs)
- **Intel** → **Intel x64**

### 2. Download & drag into Applications
1. Open the **[Official Download Center](/downloads/)** and pick the file for your chip:
   - **Apple Silicon (M1–M4)** → **`miao-desktop-macos-arm64.dmg`**
   - **Intel Mac** → **`miao-desktop-macos-x64.dmg`**
2. Double-click the downloaded `.dmg` in **Downloads**.
3. Drag the **MiaoDesktop** icon onto the **Applications** folder on the right.
4. Open **Finder → Applications** and double-click **MiaoDesktop**.
   - If macOS asks *"MiaoDesktop is an app downloaded from the internet. Are you sure you want to open it?"*, click **Open**.

---

## Step 2: Finish GitHub Sign-In (All the Way to Connected)

Follow all 6 mini-steps until you see the confirmation inside MiaoDesktop — keep the app open throughout:

### 1. Click "GitHub Login" inside MiaoDesktop
- Click **miao.biz Wallet** in the top bar (or click **Providers & Models** in the top-right and find the top **miao.biz Account** card).
- Click **GitHub Login**.

> You can also sign in on the web first at the **[Account Portal](/account/)** by clicking **Continue with GitHub** — the browser steps below are identical.

### 2. Wait for your browser to open
MiaoDesktop shows **Signing in via browser…** and automatically opens a **GitHub sign-in page** in your default browser (Safari / Chrome).

:::note[Keep MiaoDesktop open]
Leave MiaoDesktop open in the background so it automatically picks up your sign-in once you authorize in the browser.
:::

### 3. Sign in to GitHub in your browser
- **Already signed in to GitHub in this browser?** You'll jump straight to step 4.
- **Not signed in yet?**
  1. Enter your **GitHub email (or username)** and **password**.
  2. Click the green **Sign in** button.
  3. Enter your 2FA code if two-factor authentication is enabled.

### 4. Click the green "Authorize" button (First-time sign-in)
On your first sign-in, GitHub asks whether to allow Miao to verify your identity (it never modifies your repositories):

1. Scroll slightly down to the green **Authorize …** button.
2. Click that **green Authorize button**.

### 5. Wait for the automatic redirect
Wait 1–3 seconds after clicking Authorize:
- **From MiaoDesktop**: your browser redirects to a local confirmation page saying **Sign-in succeeded — you can close this tab** (if Safari/Chrome asks whether to allow opening the app, click **Allow**).
- **From the web**: you'll land in the **[Account Portal](/account/)** showing your GitHub username and balance.

### 6. Switch back to MiaoDesktop and confirm you're signed in
Return to **MiaoDesktop**. GitHub sign-in is **fully complete** when you see:
- The banner **miao.biz account linked — models ready**;
- Your balance displayed in the header or wallet card (e.g. `¥10.00` or `¥0.00`) with built-in models ready to use.

:::tip[Balance is ¥0.00?]
Click **Top up ↗** on the wallet card (or open **[Add Credit](/account/topup/)**). WeChat Pay and Alipay are supported, balance never expires, and clicking **Sync balance** back in MiaoDesktop updates your credit immediately.
:::

---

## Step 3: Send Your First Message

1. Pick any local folder from MiaoDesktop's top bar (an empty test folder or Desktop works great).
2. Type in the bottom composer:
   > Hi! What can you help me do here?
3. Press Enter. Once the AI replies, **you're all set!**

Three handy shortcuts (type `/` in the composer to see them):
- **`/new`**: start a fresh conversation
- **`/resume`**: search and resume a previous session
- **`/compact`**: summarize a long conversation to save tokens

---

## Optional Next Steps (macOS)

- **Control this Mac from your phone**: download **[mtty for macOS](/downloads/#mtty)** (`mtty-macos-arm64.zip` for Apple Silicon or `mtty-macos-x86_64.zip` for Intel), unzip and drag `mtty.app` to Applications, click **Remote Control** in the top-right and sign in with the same GitHub account; then sign in with the same GitHub account in MiaoRemote on your phone.
- **Terminal edition (`miao` CLI)**: open `mtty` or Terminal and run:
  ```bash
  curl -fsSL https://mtty.dev/miao/install | bash
  ```
  Then open a **fresh tab** and run `miao`.
- **Use your own API keys**: open **Providers & Models** in MiaoDesktop to add OpenAI, Anthropic, DeepSeek, Volcengine, or any custom compatible API key.

---

## Mac Troubleshooting

1. **The `.dmg` says unsupported architecture or won't open?**
   Check **🍎 → About This Mac**: Apple Silicon (M1–M4) needs `arm64.dmg`; Intel Macs need `x64.dmg`.
2. **Browser hangs or shows sign-in failed after clicking "GitHub Login"?**
   Check that `github.com` opens normally; if an error appears, **do not refresh the old callback tab** — close it and click **GitHub Login** in MiaoDesktop again.
3. **Browser says sign-in succeeded, but balance hasn't refreshed in MiaoDesktop?**
   Switch back to MiaoDesktop and click **Sync balance** on the wallet card.
4. **Phone doesn't see this Mac?**
   Make sure both use the **same GitHub account**, the Mac isn't asleep with the lid closed, and `mtty` Remote Control is `ON`, then long-press Remote Control on mobile → **Refresh computers**.
