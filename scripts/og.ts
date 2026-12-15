#!/usr/bin/env bun
/// <reference types="bun" />
//
// Renders the social preview cards into public/og/. The PNGs are committed, so
// this only needs to run when the copy or the brand changes:
//
//   bun run og
//
// Chromium does the rendering because the cards mix Chinese and English in the
// site's own font stack, and a browser is the only tool here that already knows
// how to lay that out. The palette and the marks are read from the files the
// pages use, so a card cannot drift from the site.

import { mkdir } from "node:fs/promises"
import { dirname, join } from "node:path"
import { chromium } from "playwright"

const ROOT = dirname(import.meta.dir)
const OUT = join(ROOT, "public/og")

const WIDTH = 1200
const HEIGHT = 630
const MARK = 56
const CAT_MARK = 72

interface Card {
  file: string
  lang: "en" | "zh"
  mark: string
  /** Empty on the home cards, which carry the site cat instead. */
  name: string
  headline: string
  /** Second line of the headline, set in italic in the product's colour. */
  accent: string
  /** Colour of the accent line. */
  ink: string
  sub: string
}

// The component templates size the svg from a prop, which does not exist
// outside Astro.
async function markFrom(path: string, size: number) {
  const source = await Bun.file(join(ROOT, path)).text()
  const svg = source.match(/<svg[\s\S]*?<\/svg>/)?.[0]
  if (!svg) throw new Error(`${path}: expected an inline <svg>`)
  return svg.replaceAll("{size}", String(size))
}

// miao's mark is a committed bitmap. Inline it so a card rendered from a
// string does not depend on a served URL.
async function pngMark(path: string, size: number) {
  const bytes = await Bun.file(join(ROOT, path)).arrayBuffer()
  const url = `data:image/png;base64,${Buffer.from(bytes).toString("base64")}`
  return `<img src="${url}" width="${size}" height="${size}" alt="" style="display:block" />`
}

const tokens = await Bun.file(join(ROOT, "src/styles/tokens.css")).text()

// The pages load their faces through @fontsource; a card is rendered from a
// string with no bundler, so the same files are inlined as data URLs.
async function face(family: string, file: string, style = "normal", weight = "400") {
  const bytes = await Bun.file(join(ROOT, "node_modules", file)).arrayBuffer()
  const url = `data:font/woff2;base64,${Buffer.from(bytes).toString("base64")}`
  return `@font-face { font-family: "${family}"; font-style: ${style}; font-weight: ${weight}; src: url(${url}) format("woff2"); }`
}

const faces = (
  await Promise.all([
    face(
      "Bodoni Moda Variable",
      "@fontsource-variable/bodoni-moda/files/bodoni-moda-latin-wght-normal.woff2",
      "normal",
      "400 900",
    ),
    face(
      "Bodoni Moda Variable",
      "@fontsource-variable/bodoni-moda/files/bodoni-moda-latin-wght-italic.woff2",
      "italic",
      "400 900",
    ),
    face(
      "Instrument Sans Variable",
      "@fontsource-variable/instrument-sans/files/instrument-sans-latin-wght-normal.woff2",
      "normal",
      "400 700",
    ),
    face(
      "JetBrains Mono Variable",
      "@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2",
      "normal",
      "100 800",
    ),
  ])
).join("\n")
const miaoMark = await pngMark("public/miao/mark.png", CAT_MARK)
const mttyMark = await markFrom("src/components/site/MttyMark.astro", MARK)
const remoteMark = await markFrom("src/components/site/RemoteMark.astro", MARK)
const desktopMark = await markFrom("src/components/site/DesktopMark.astro", MARK)
const siteMark = await pngMark("public/miao/mark.png", CAT_MARK)

const cards: Card[] = [
  {
    file: "home-en.png",
    lang: "en",
    mark: siteMark,
    name: "",
    headline: "A coding agent",
    accent: "for the terminal.",
    ink: "var(--miao-2)",
    sub: "Open source. Lean context, visible cost, one-line install.",
  },
  {
    file: "home-zh.png",
    lang: "zh",
    mark: siteMark,
    name: "",
    headline: "终端里的",
    accent: "编码代理。",
    ink: "var(--miao-2)",
    sub: "开源。上下文精简，费用可见，一行安装。",
  },
  {
    file: "miao-en.png",
    lang: "en",
    mark: miaoMark,
    name: "miao",
    headline: "Lean context.",
    accent: "Lower cost.",
    ink: "var(--miao-2)",
    sub: "Visible cost per turn. Open source, one-line install.",
  },
  {
    file: "miao-zh.png",
    lang: "zh",
    mark: miaoMark,
    name: "miao",
    headline: "上下文精简，",
    accent: "费用更低。",
    ink: "var(--miao-2)",
    sub: "费用逐轮可见。开源，一行安装。",
  },
  {
    file: "mtty-en.png",
    lang: "en",
    mark: mttyMark,
    name: "mtty",
    headline: "Terminal, editor,",
    accent: "agents in one window.",
    ink: "var(--mtty-accent)",
    sub: "A terminal and editor in Rust. Local and remote.",
  },
  {
    file: "mtty-zh.png",
    lang: "zh",
    mark: mttyMark,
    name: "mtty",
    headline: "终端、编辑器与代理。",
    accent: "同处一窗。",
    ink: "var(--mtty-accent)",
    sub: "用 Rust 编写。本地与远程一致。",
  },
  {
    file: "remote-en.png",
    lang: "en",
    mark: remoteMark,
    name: "remote",
    headline: "Control every agent,",
    accent: "from your pocket.",
    ink: "var(--remote-ink)",
    sub: "End-to-end encrypted mobile remote for mtty, miao, agy, Claude Code and Codex.",
  },
  {
    file: "remote-zh.png",
    lang: "zh",
    mark: remoteMark,
    name: "remote",
    headline: "电脑终端与 AI 代理，",
    accent: "装进口袋。",
    ink: "var(--remote-ink)",
    sub: "端到端加密手机远控，支持 mtty、miao、agy、Claude Code 与 Codex。",
  },
  {
    file: "desktop-en.png",
    lang: "en",
    mark: desktopMark,
    name: "desktop",
    headline: "Three-pane studio,",
    accent: "powered by Rust.",
    ink: "var(--desktop-ink)",
    sub: "Native desktop studio for miao. Steps, inline Git diffs, approvals and workspace shell in one window.",
  },
  {
    file: "desktop-zh.png",
    lang: "zh",
    mark: desktopMark,
    name: "desktop",
    headline: "三栏桌面工作台，",
    accent: "原生驱动。",
    ink: "var(--desktop-ink)",
    sub: "miao 原生桌面客户端。步骤清单、Git Diff 审阅、权限确认与内联终端同处一窗。",
  },
]

// Dark only. The pages follow the reader's preference, but a card is rendered
// once and has to look right against both light and dark timelines, and the
// dark ground is what both products look like.
function cardHtml(card: Card) {
  return `<!doctype html>
<html lang="${card.lang}">
<head><meta charset="utf-8"><style>
${faces}
${tokens}

* { box-sizing: border-box; margin: 0; }

body {
  width: ${WIDTH}px;
  height: ${HEIGHT}px;
  overflow: hidden;
  background: var(--bg);
  color: var(--fg);
  font-family: var(--font-sans);
}

.card {
  position: relative;
  height: 100%;
  padding: 78px 84px;
  display: flex;
  flex-direction: column;
}

.top {
  display: flex;
  align-items: center;
  gap: 20px;
}

.name {
  font-family: var(--font-mono);
  font-size: 38px;
  font-weight: 600;
  letter-spacing: -0.02em;
}

/* Eats the gap so the headline sits low and the foot stays pinned. */
.spacer { flex: 1; }

.headline {
  font-family: var(--font-display);
  font-size: ${card.lang === "zh" ? 66 : 80}px;
  font-weight: 500;
  line-height: ${card.lang === "zh" ? 1.2 : 1.02};
  letter-spacing: ${card.lang === "zh" ? "0" : "-0.015em"};
}

.headline em {
  display: block;
  color: ${card.ink};
  font-style: ${card.lang === "zh" ? "normal" : "italic"};
}

.sub {
  margin-top: 22px;
  max-width: 900px;
  color: var(--fg-muted);
  font-size: 26px;
  line-height: 1.45;
}

.foot {
  margin-top: 66px;
  display: flex;
  align-items: center;
  gap: 20px;
  color: var(--fg-faint);
  font-family: var(--font-mono);
  font-size: 22px;
}

.rule {
  width: 44px;
  height: 2px;
  background: var(--border-strong);
}
</style></head>
<body>
  <div class="card">
    <div class="top">${card.mark}${card.name ? `<span class="name">${card.name}</span>` : ""}</div>
    <div class="spacer"></div>
    <h1 class="headline">${card.headline}<em>${card.accent}</em></h1>
    <p class="sub">${card.sub}</p>
    <div class="foot"><span class="rule"></span><span>mtty.dev</span></div>
  </div>
</body></html>`
}

await mkdir(OUT, { recursive: true })

// The installed Chrome rather than a bundled Chromium: the cards are rendered
// once and committed, so there is no reason to pull a second browser down for
// it. Drop the channel and run `bunx playwright install chromium-headless-shell`
// if this ever has to run somewhere Chrome is absent.
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" },
)
const tab = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT } })

for (const card of cards) {
  await tab.setContent(cardHtml(card), { waitUntil: "load" })
  // Without this the screenshot can land before the CJK fallback resolves and
  // the Chinese cards come out in a substitute face.
  await tab.evaluate(() => document.fonts.ready)
  await tab.screenshot({ path: join(OUT, card.file) })
  console.log(`wrote public/og/${card.file}`)
}

await browser.close()
