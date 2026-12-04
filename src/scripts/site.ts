// Fades sections in as they reach the viewport.
//
// The hiding class is applied from here rather than written into the markup, and
// only to elements that are still below the fold at load. So the page is whole
// without JavaScript, and nothing already on screen can flash as this file
// arrives.

const targets = document.querySelectorAll<HTMLElement>("[data-reveal]")

// The hairline under the header is the page's reading progress. It is updated
// in a frame callback so a fast scroll cannot queue a write per event.
const progress = document.querySelector<HTMLElement>(".scroll-progress")

if (progress) {
  let frame = 0
  const update = () => {
    frame = 0
    const max = document.documentElement.scrollHeight - window.innerHeight
    const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
    progress.style.transform = `scaleX(${ratio})`
    document.documentElement.dataset.scrolled = window.scrollY > 8 ? "true" : "false"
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
    (target) => target.getBoundingClientRect().top > window.innerHeight * 0.85,
  )

  if (pending.length > 0) {
    for (const target of pending) target.classList.add("reveal-pending")

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          entry.target.classList.add("is-revealed")
          observer.unobserve(entry.target)
        }
      },
      // A little way in, so nothing flickers at the very bottom edge.
      { rootMargin: "0px 0px -10% 0px" },
    )

    for (const target of pending) observer.observe(target)

    // Backstop for the case where the observer is present but never reports.
    setTimeout(() => {
      for (const target of pending) target.classList.add("is-revealed")
    }, 2500)
  }
}

// Copy buttons next to commands. The command text is read from the element the
// button points at, so what is copied is exactly what is shown.
for (const button of document.querySelectorAll<HTMLButtonElement>("[data-copy]")) {
  button.hidden = !navigator.clipboard
  button.addEventListener("click", async () => {
    const source = document.getElementById(button.dataset.copy ?? "")
    if (!source) return
    await navigator.clipboard.writeText(source.textContent?.trim() ?? "")
    button.dataset.state = "copied"
    setTimeout(() => delete button.dataset.state, 1600)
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

// Region edition preview menu (Global / China Mainland). The China Mainland
// domain is pending ICP filing, so selecting it previews the notice inline
// while keeping the current Global edition active.
for (const menu of document.querySelectorAll<HTMLElement>("[data-region-menu]")) {
  const trigger = menu.querySelector<HTMLButtonElement>("[data-region-trigger]")
  const panel = menu.querySelector<HTMLElement>("[data-region-panel]")
  const note = menu.querySelector<HTMLElement>("[data-region-note]")
  const options = menu.querySelectorAll<HTMLButtonElement>("[data-region-choice]")
  if (!trigger || !panel) continue

  const setOpen = (open: boolean) => {
    panel.hidden = !open
    trigger.setAttribute("aria-expanded", String(open))
    if (!open && note) note.hidden = true
  }

  trigger.addEventListener("click", (event) => {
    event.stopPropagation()
    setOpen(Boolean(panel.hidden))
  })

  for (const option of options) {
    option.addEventListener("click", () => {
      const choice = option.dataset.regionChoice
      if (choice === "cn") {
        if (note) note.hidden = false
        return
      }
      if (note) note.hidden = true
      setOpen(false)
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
