// @ts-check
import { defineConfig } from "astro/config"
import starlight from "@astrojs/starlight"

// mtty.dev is the umbrella site for two products: miao (an AI coding agent) and
// mtty (a Rust terminal emulator). Hand-written marketing pages own the root;
// Starlight renders the documentation under /docs.
//
// Starlight's `base` option applies to the whole project, so `base: "/docs"`
// would push src/pages/index.astro to /docs/ as well — and the marketing home
// has to own "/". The content directory is therefore nested one level deeper
// (src/content/docs/docs/**), which is the approach Starlight documents for
// mounting at a subpath: https://github.com/withastro/starlight/discussions/966
const SITE_URL = process.env.SITE_URL || "https://mtty.dev"
const IS_CN_EDITION = process.env.SITE_EDITION === "cn" || SITE_URL.includes("miao.biz")

export default defineConfig({
  site: SITE_URL,
  output: "static",
  devToolbar: { enabled: false },
  integrations: [
    starlight({
      title: IS_CN_EDITION ? "miao.biz" : "mtty.dev",
      description:
        "miao — an AI coding agent for the terminal. mtty — an AI-native terminal and editor for local and remote work, written in Rust.",
      defaultLocale: "root",
      locales: {
        root: { label: "English", lang: "en" },
        zh: { label: "简体中文", lang: "zh-CN" },
      },
      social: [{ icon: "github", label: "GitHub", href: "https://github.com/mttydev" }],
      components: { SiteTitle: "./src/components/starlight/SiteTitle.astro" },
      favicon: "/favicon.png",
      customCss: [
        "@fontsource-variable/bodoni-moda/wght.css",
        "@fontsource-variable/plus-jakarta-sans/wght.css",
        "@fontsource-variable/noto-sans-sc/wght.css",
        "@fontsource-variable/jetbrains-mono/wght.css",
        "./src/styles/tokens.css",
        "./src/styles/starlight.css",
      ],
      sidebar: [
        {
          label: "Getting Started",
          translations: { zh: "新手手册" },
          items: [
            {
              label: "Choose Your System",
              translations: { zh: "选择你的电脑系统" },
              slug: "docs/getting-started",
            },
            {
              label: "Windows Beginner's Guide",
              translations: { zh: "Windows 零基础手册" },
              slug: "docs/getting-started-windows",
            },
            {
              label: "Mac Beginner's Guide",
              translations: { zh: "Mac 零基础手册" },
              slug: "docs/getting-started-macos",
            },
          ],
        },
        {
          label: "miao",
          translations: { zh: "miao" },
          items: [{ autogenerate: { directory: "docs/miao" } }],
        },
        {
          label: "mtty",
          translations: { zh: "mtty" },
          items: [{ autogenerate: { directory: "docs/mtty" } }],
        },
        {
          label: "About",
          translations: { zh: "关于" },
          items: [{ autogenerate: { directory: "docs/about" } }],
        },
      ],
    }),
  ],
})
