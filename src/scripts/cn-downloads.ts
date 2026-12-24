export function isCnEditionHost(hostname = window.location.hostname): boolean {
  return /(^|\.)miao\.biz$/i.test(hostname)
}

export function rewriteCnDownloadUrl(url: string): string {
  if (url.startsWith("https://github.com/mttydev/miao/releases/latest/download/")) {
    return `https://mtty.dev/downloads/miao/latest/${url.slice("https://github.com/mttydev/miao/releases/latest/download/".length)}`
  }
  if (url.startsWith("https://github.com/mttydev/mtty/releases/latest/download/")) {
    return `https://mtty.dev/downloads/mtty/latest/${url.slice("https://github.com/mttydev/mtty/releases/latest/download/".length)}`
  }
  if (url === "https://github.com/mttydev/miao/releases/latest" || url === "https://github.com/mttydev/miao/releases") {
    return "https://mtty.dev/zh/downloads/#miao"
  }
  if (url === "https://github.com/mttydev/mtty/releases/latest" || url === "https://github.com/mttydev/mtty/releases") {
    return "https://mtty.dev/zh/downloads/#mtty"
  }
  return url
}

export function applyCnDomesticDownloads(root: ParentNode = document): void {
  if (!isCnEditionHost()) return

  for (const link of root.querySelectorAll<HTMLAnchorElement>("a[href]")) {
    const raw = link.getAttribute("href")
    if (!raw) continue
    const rewritten = rewriteCnDownloadUrl(raw)
    if (rewritten !== raw) link.setAttribute("href", rewritten)
  }

  for (const code of root.querySelectorAll("code")) {
    const walker = document.createTreeWalker(code, NodeFilter.SHOW_TEXT)
    let node: Node | null = walker.nextNode()
    while (node) {
      const value = node.nodeValue ?? ""
      if (
        value.includes("https://github.com/mttydev/miao/releases/latest/download/") ||
        value.includes("https://github.com/mttydev/mtty/releases/latest/download/")
      ) {
        node.nodeValue = value
          .replaceAll(
            "https://github.com/mttydev/miao/releases/latest/download/",
            "https://mtty.dev/downloads/miao/latest/",
          )
          .replaceAll(
            "https://github.com/mttydev/mtty/releases/latest/download/",
            "https://mtty.dev/downloads/mtty/latest/",
          )
      }
      node = walker.nextNode()
    }
  }
}
