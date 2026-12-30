import { applyCnDomesticDownloads, isCnEditionHost } from "./cn-downloads"

// Capture ?ref=CODE referral parameter on any landing page so it persists across OAuth sign-in.
try {
  const refParam = new URLSearchParams(window.location.search).get("ref")
  if (refParam) {
    const cleanRef = refParam.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 16)
    if (cleanRef.length >= 4) {
      localStorage.setItem("miao_ref_code", cleanRef)
    }
  }
} catch {}

// Fades sections in as they reach the viewport.
//
// The hiding class is applied from here rather than written into the markup, and
// only to elements that are still below the fold at load. So the page is whole
// without JavaScript, and nothing already on screen can flash as this file
// arrives.

const targets = document.querySelectorAll<HTMLElement>("[data-reveal]")

// Always start slide-based pages at the first slide after a reload unless the
// URL explicitly targets an in-page anchor hash.
if (!location.hash && document.querySelector("[data-slide]")) {
  if ("scrollRestoration" in history) history.scrollRestoration = "manual"
  window.scrollTo({ top: 0, left: 0, behavior: "instant" })
  addEventListener("pageshow", () => {
    if (!location.hash) window.scrollTo({ top: 0, left: 0, behavior: "instant" })
  })
}

// The hairline under the header is the page's reading progress. It is updated
// in a frame callback so a fast scroll cannot queue a write per event.
const progress = document.querySelector<HTMLElement>(".scroll-progress")

if (progress) {
  let frame = 0
  let lastScrolled: boolean | null = null
  const update = () => {
    frame = 0
    const max = document.documentElement.scrollHeight - window.innerHeight
    const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
    progress.style.transform = `scaleX(${ratio})`
    const scrolled = window.scrollY > 8
    if (scrolled !== lastScrolled) {
      lastScrolled = scrolled
      document.documentElement.dataset.scrolled = scrolled ? "true" : "false"
    }
  }
  const request = () => {
    if (!frame) frame = requestAnimationFrame(update)
  }
  addEventListener("scroll", request, { passive: true })
  addEventListener("resize", request)
  update()
}

if (targets.length > 0 && "IntersectionObserver" in window) {
  const pending = Array.from(targets).filter(
    (target) => target.getBoundingClientRect().top > window.innerHeight * 0.88,
  )

  if (pending.length > 0) {
    for (const target of pending) target.classList.add("reveal-pending")

    const reveal = (el: Element) => {
      el.classList.add("is-revealed")
      // Release will-change GPU layers once all staggered children settle.
      setTimeout(() => {
        el.classList.remove("reveal-pending", "is-revealed")
      }, 1400)
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          reveal(entry.target)
          observer.unobserve(entry.target)
        }
      },
      // Trigger only once the slide has entered the lower quarter of the
      // viewport so the entrance animation plays right as you land on the
      // page, while still firing reliably on tall sections and mobile.
      { threshold: 0, rootMargin: "0px 0px -26% 0px" },
    )

    for (const target of pending) observer.observe(target)

    // Backstop for tall slides or environments where IO never fires.
    setTimeout(() => {
      for (const target of pending) {
        if (target.getBoundingClientRect().top < window.innerHeight * 0.75) {
          reveal(target)
        }
      }
    }, 1800)
  }
}

// Slide-by-slide navigation rail for pages marked with [data-slide].
const slides = Array.from(document.querySelectorAll<HTMLElement>("[data-slide]"))
if (slides.length > 1) {
  const rail = document.createElement("nav")
  rail.className = "slide-rail"
  rail.setAttribute("aria-label", document.documentElement.lang === "zh-CN" ? "页面章节导航" : "Page sections")

  const dots = slides.map((slide, index) => {
    const label = slide.dataset.slideLabel ?? `${index + 1}`
    const btn = document.createElement("button")
    btn.type = "button"
    btn.className = "slide-dot"
    btn.setAttribute("aria-label", label)
    if (index === 0) btn.setAttribute("aria-current", "true")
    const tip = document.createElement("span")
    tip.className = "slide-dot-label"
    tip.textContent = label
    btn.appendChild(tip)
    btn.addEventListener("click", () => {
      slide.scrollIntoView({ behavior: "smooth", block: "start" })
    })
    rail.appendChild(btn)
    return btn
  })

  document.body.appendChild(rail)

  let lastActive = -1
  const setActive = (index: number) => {
    if (index === lastActive) return
    lastActive = index
    for (let i = 0; i < dots.length; i++) {
      if (i === index) dots[i].setAttribute("aria-current", "true")
      else dots[i].removeAttribute("aria-current")
    }
    const tone = slides[index]?.dataset.slideTone
    if (tone === "dark") rail.dataset.railTone = "dark"
    else delete rail.dataset.railTone
  }

  let railFrame = 0
  const syncRail = () => {
    railFrame = 0
    const anchor = window.innerHeight * 0.42
    let active = 0
    for (let i = 0; i < slides.length; i++) {
      const rect = slides[i].getBoundingClientRect()
      if (rect.top <= anchor) active = i
    }
    setActive(active)
  }

  const requestRail = () => {
    if (!railFrame) railFrame = requestAnimationFrame(syncRail)
  }

  addEventListener("scroll", requestRail, { passive: true })
  addEventListener("resize", requestRail)
  syncRail()
}

// Smooth-scroll explicit scroll-cue anchor clicks without turning on global
// smooth scroll (which fights wheel scrolling and scroll-snap on Windows).
for (const cue of document.querySelectorAll<HTMLAnchorElement>(".scroll-cue")) {
  cue.addEventListener("click", (event) => {
    const id = cue.getAttribute("href")?.slice(1)
    if (!id) return
    const target = document.getElementById(id)
    if (!target) return
    event.preventDefault()
    target.scrollIntoView({ behavior: "smooth", block: "start" })
  })
}

// Copy buttons next to commands. The command text is read from the element the
// button points at, so what is copied is exactly what is shown.
for (const button of document.querySelectorAll<HTMLButtonElement>("[data-copy]")) {
  button.hidden = !navigator.clipboard
  button.addEventListener("click", async () => {
    const source = document.getElementById(button.dataset.copy ?? "")
    if (!source) return
    try {
      await navigator.clipboard.writeText(source.textContent?.trim() ?? "")
      button.dataset.state = "copied"
      setTimeout(() => delete button.dataset.state, 1600)
    } catch {
      // Clipboard write can fail in non-secure contexts or restricted webviews.
    }
  })
}

// Install commands: show one platform at a time, starting with the visitor's.
// Without this script both commands stay listed with their captions.
const windows = /win/i.test(
  (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ??
    navigator.platform ??
    navigator.userAgent,
)
for (const install of document.querySelectorAll<HTMLElement>("[data-install]")) {
  const tabs = install.querySelectorAll<HTMLButtonElement>("[data-os]")
  const select = (os: string) => {
    for (const tab of tabs) tab.setAttribute("aria-selected", String(tab.dataset.os === os))
    for (const panel of install.querySelectorAll<HTMLElement>("[data-os-panel]"))
      panel.hidden = panel.dataset.osPanel !== os
  }
  for (const tab of tabs) tab.addEventListener("click", () => select(tab.dataset.os ?? "unix"))
  install.querySelector<HTMLElement>("[role=tablist]")?.removeAttribute("hidden")
  install.dataset.ready = ""
  select(windows ? "windows" : "unix")
}

// Generic tabbed command bars (e.g. mtty hero source / CLI commands).
for (const group of document.querySelectorAll<HTMLElement>("[data-cmd-tabs]")) {
  const tabs = group.querySelectorAll<HTMLButtonElement>("[data-tab]")
  const select = (key: string) => {
    for (const tab of tabs) tab.setAttribute("aria-selected", String(tab.dataset.tab === key))
    for (const panel of group.querySelectorAll<HTMLElement>("[data-tab-panel]"))
      panel.hidden = panel.dataset.tabPanel !== key
  }
  for (const tab of tabs) tab.addEventListener("click", () => select(tab.dataset.tab ?? "source"))
  group.querySelector<HTMLElement>("[role=tablist]")?.removeAttribute("hidden")
  group.dataset.ready = ""
  select(tabs[0]?.dataset.tab ?? "source")
}

// Desktop OS switcher: syncs macOS / Windows download buttons, preview notices,
// and install command tabs across the Desktop page, defaulting to the visitor's OS.
const desktopRoots = document.querySelectorAll<HTMLElement>("[data-desktop-os-tabs]")
const desktopOsPanels = document.querySelectorAll<HTMLElement>("[data-desktop-os-panel]")
if (desktopRoots.length > 0 || desktopOsPanels.length > 0) {
  const platformString =
    (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ??
    navigator.platform ??
    navigator.userAgent
  const isMacVisitor = /mac/i.test(platformString) && !windows
  let activeDesktopOs: "macos" | "windows" = isMacVisitor ? "macos" : "windows"

  const syncDesktopOs = (os: "macos" | "windows") => {
    activeDesktopOs = os
    for (const panel of desktopOsPanels) {
      panel.hidden = panel.dataset.desktopOsPanel !== os
    }
    for (const root of desktopRoots) {
      const tabs = root.querySelectorAll<HTMLButtonElement>("[data-desktop-tab]")
      const panels = root.querySelectorAll<HTMLElement>("[data-desktop-panel]")
      for (const tab of tabs) tab.setAttribute("aria-selected", String(tab.dataset.desktopTab === os))
      for (const panel of panels) panel.hidden = panel.dataset.desktopPanel !== os
    }
  }

  for (const root of desktopRoots) {
    const tabs = root.querySelectorAll<HTMLButtonElement>("[data-desktop-tab]")
    const panels = root.querySelectorAll<HTMLElement>("[data-desktop-panel]")
    for (const tab of tabs) {
      tab.addEventListener("click", () => {
        const key = tab.dataset.desktopTab ?? "windows"
        if (key === "macos" || key === "windows") {
          syncDesktopOs(key)
          return
        }
        for (const t of tabs) t.setAttribute("aria-selected", String(t.dataset.desktopTab === key))
        for (const p of panels) p.hidden = p.dataset.desktopPanel !== key
      })
    }
    root.querySelector<HTMLElement>("[role=tablist]")?.removeAttribute("hidden")
    root.dataset.ready = ""
  }

  syncDesktopOs(activeDesktopOs)
}

// The theme switch writes the same key Starlight uses, so the choice carries
// into the documentation and back.
for (const button of document.querySelectorAll<HTMLButtonElement>("[data-theme-toggle]")) {
  button.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "light" ? "dark" : "light"
    document.documentElement.dataset.theme = next
    try {
      localStorage.setItem("starlight-theme", next)
    } catch {
      // Storage can be unavailable (private windows); the switch still works
      // for this page view.
    }
  })
}

// Region edition switcher (Global mtty.dev <-> China Mainland miao.biz).
// Detects the current host at runtime so the same static build works seamlessly
// on both domains and preserves the current route when switching editions.
const isCnEdition = isCnEditionHost()
const currentEdition = isCnEdition ? "cn" : "global"

if (isCnEdition) {
  for (const el of document.querySelectorAll<HTMLElement>("[data-site-wordmark]")) {
    el.innerHTML = "MIAO<em>.BIZ</em>"
  }
  for (const el of document.querySelectorAll<HTMLElement>("[data-footer-brand-text]")) {
    el.innerHTML = 'miao<span class="tld">.biz</span>'
  }
  for (const el of document.querySelectorAll<HTMLElement>("[data-footer-copy]")) {
    const year = new Date().getFullYear()
    el.textContent = `© ${year} 乐构未来（上海）智能科技有限公司 · miao.biz`
  }
  for (const el of document.querySelectorAll<HTMLElement>("[data-footer-icp], [data-cn-only]")) {
    el.hidden = false
  }
  applyCnDomesticDownloads()
}

for (const menu of document.querySelectorAll<HTMLElement>("[data-region-menu]")) {
  const trigger = menu.querySelector<HTMLButtonElement>("[data-region-trigger]")
  const label = menu.querySelector<HTMLElement>("[data-region-label]")
  const panel = menu.querySelector<HTMLElement>("[data-region-panel]")
  const options = menu.querySelectorAll<HTMLButtonElement>("[data-region-choice]")
  if (!trigger || !panel) continue

  for (const option of options) {
    const choice = option.dataset.regionChoice
    const active = choice === currentEdition
    option.classList.toggle("is-active", active)
    option.setAttribute("aria-checked", String(active))
    const badge = option.querySelector<HTMLElement>("[data-region-badge]")
    if (badge) {
      badge.classList.toggle("active", active)
      badge.textContent = active ? badge.dataset.activeText ?? "" : badge.dataset.idleText ?? ""
    }
    if (active && label && option.dataset.choiceLabel) {
      label.textContent = option.dataset.choiceLabel
    }
  }

  const setOpen = (open: boolean) => {
    panel.hidden = !open
    trigger.setAttribute("aria-expanded", String(open))
  }

  trigger.addEventListener("click", (event) => {
    event.stopPropagation()
    setOpen(Boolean(panel.hidden))
  })

  for (const option of options) {
    option.addEventListener("click", () => {
      const choice = option.dataset.regionChoice
      if (choice === currentEdition) {
        setOpen(false)
        return
      }
      const targetOrigin = choice === "cn" ? "https://miao.biz" : "https://mtty.dev"
      const suffix = `${window.location.pathname}${window.location.search}${window.location.hash}`
      window.location.href = `${targetOrigin}${suffix}`
    })
  }

  document.addEventListener("click", (event) => {
    if (!panel.hidden && !menu.contains(event.target as Node)) setOpen(false)
  })

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !panel.hidden) {
      setOpen(false)
      trigger.focus()
    }
  })
}

// Mirror login state onto the top header button (ChatGPT-style):
// logged out -> "登录 / Log in" to /account/sign-in;
// logged in  -> pill with orange live dot + handle straight to /account.
const syncHeaderAccount = () => {
  let signedIn = false
  let handle = ""
  try {
    const hasSessionToken = Boolean(
      localStorage.getItem("mtty.account.hub.token.v1") || sessionStorage.getItem("mtty.account.hub.token.v1"),
    )
    const raw = localStorage.getItem("mtty.account.portal.v1")
    if (hasSessionToken && raw) {
      const parsed = JSON.parse(raw) as { signedIn?: boolean; profile?: { handle?: string; name?: string } }
      signedIn = Boolean(parsed.signedIn)
      handle = parsed.profile?.handle || parsed.profile?.name || ""
    }
  } catch {
    signedIn = false
  }
  for (const link of document.querySelectorAll<HTMLAnchorElement>("[data-header-account]")) {
    const label = link.querySelector<HTMLElement>("[data-account-label]")
    const dot = link.querySelector<HTMLElement>("[data-account-dot]")
    const icon = link.querySelector<SVGElement>("[data-account-icon]")
    link.classList.toggle("is-signed-in", signedIn)
    link.href = signedIn ? (link.dataset.portalHref ?? "/account") : (link.dataset.signinHref ?? "/account/sign-in")
    if (dot) dot.hidden = !signedIn
    if (icon) icon.style.display = signedIn ? "none" : ""
    if (label) {
      label.textContent = signedIn
        ? handle || (link.dataset.portalLabel ?? "Account")
        : (link.dataset.signinLabel ?? "Log in")
    }
  }
}

syncHeaderAccount()
window.addEventListener("mtty-account-change", syncHeaderAccount)
window.addEventListener("storage", syncHeaderAccount)
