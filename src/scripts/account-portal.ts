// Client controller for the beginner-friendly GitHub Account Page (/account).
// Uses plain language, keeps demo state in localStorage, and links directly to
// live Hub (hub.mtty.dev) and billing console (my.miao.biz / my.mtty.dev).

interface StoredHost {
  id: string
  name: string
  descZh: string
  descEn: string
  online: boolean
  lastSeenZh: string
  lastSeenEn: string
}

interface StoredKey {
  id: string
  name: string
  prefix: string
  created: string
  lastUsedZh: string
  lastUsedEn: string
}

interface StoredSession {
  id: string
  deviceZh: string
  deviceEn: string
  locationZh: string
  locationEn: string
  current: boolean
  activeZh: string
  activeEn: string
}

interface PortalState {
  signedIn: boolean
  profile: {
    name: string
    handle: string
    email: string
  }
  hosts: StoredHost[]
  keys: StoredKey[]
  sessions: StoredSession[]
  prefs: {
    defaultModel: string
    reasoningEffort: string
  }
}

const STORAGE_KEY = "mtty.account.portal.v1"

function defaultState(): PortalState {
  return {
    signedIn: false,
    profile: {
      name: "GitHub 用户",
      handle: "mttydev-user",
      email: "developer@users.noreply.github.com",
    },
    hosts: [
      {
        id: "host_win_main",
        name: "我的 Windows 电脑",
        descZh: "Windows 11 · Miao 桌面版",
        descEn: "Windows 11 · Miao Desktop",
        online: true,
        lastSeenZh: "正在运行",
        lastSeenEn: "Running now",
      },
      {
        id: "host_linux_build",
        name: "Ubuntu 开发机",
        descZh: "Linux · 3 个进行中的任务",
        descEn: "Linux · 3 active tasks",
        online: true,
        lastSeenZh: "正在运行",
        lastSeenEn: "Running now",
      },
      {
        id: "host_mac_laptop",
        name: "MacBook Pro",
        descZh: "macOS · Miao 桌面版",
        descEn: "macOS · Miao Desktop",
        online: false,
        lastSeenZh: "2 天前使用过",
        lastSeenEn: "Used 2 days ago",
      },
    ],
    keys: [
      {
        id: "key_default_cli",
        name: "主力电脑",
        prefix: "sk-miao-8f4a…29c1",
        created: "2026-12-01",
        lastUsedZh: "12 分钟前使用",
        lastUsedEn: "Used 12m ago",
      },
      {
        id: "key_desktop_app",
        name: "备用笔记本",
        prefix: "sk-miao-3c9e…7b04",
        created: "2026-12-14",
        lastUsedZh: "今天用过",
        lastUsedEn: "Used today",
      },
    ],
    sessions: [
      {
        id: "sess_web_current",
        deviceZh: "当前网页浏览器",
        deviceEn: "This web browser",
        locationZh: "上海",
        locationEn: "Shanghai",
        current: true,
        activeZh: "当前使用中",
        activeEn: "Active now",
      },
      {
        id: "sess_desktop",
        deviceZh: "Miao 电脑桌面版（Windows）",
        deviceEn: "Miao Desktop (Windows)",
        locationZh: "上海",
        locationEn: "Shanghai",
        current: false,
        activeZh: "18 分钟前",
        activeEn: "18m ago",
      },
      {
        id: "sess_ios",
        deviceZh: "Miao 手机端（iPhone）",
        deviceEn: "Miao Mobile (iPhone)",
        locationZh: "上海",
        locationEn: "Shanghai",
        current: false,
        activeZh: "1 小时前",
        activeEn: "1h ago",
      },
    ],
    prefs: {
      defaultModel: "deepseek-v4-1-flash",
      reasoningEffort: "medium",
    },
  }
}

function loadState(): PortalState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultState()
    const parsed = JSON.parse(raw) as Partial<PortalState>
    const base = defaultState()
    const validHosts =
      Array.isArray(parsed.hosts) && parsed.hosts.every((h) => typeof h?.descZh === "string")
        ? parsed.hosts
        : base.hosts
    const validSessions =
      Array.isArray(parsed.sessions) && parsed.sessions.every((s) => typeof s?.deviceZh === "string")
        ? parsed.sessions
        : base.sessions
    return {
      ...base,
      ...parsed,
      profile: { ...base.profile, ...(parsed.profile ?? {}) },
      prefs: { ...base.prefs, ...(parsed.prefs ?? {}) },
      hosts: validHosts,
      keys: Array.isArray(parsed.keys) ? parsed.keys : base.keys,
      sessions: validSessions,
    }
  } catch {
    return defaultState()
  }
}

function saveState(state: PortalState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Ignore storage errors in private browsing.
  }
  window.dispatchEvent(new CustomEvent("mtty-account-change"))
}

function randomSecretKey(): { full: string; prefix: string } {
  const alphabet = "abcdef0123456789"
  const bytes = new Uint8Array(32)
  crypto.getRandomValues(bytes)
  let hex = ""
  for (const b of bytes) hex += alphabet[b % alphabet.length]
  const full = `sk-miao-${hex}`
  return { full, prefix: `sk-miao-${hex.slice(0, 4)}…${hex.slice(-4)}` }
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
}

const portalRoot = document.querySelector<HTMLElement>("[data-account-portal]")
if (portalRoot) {
  const lang = portalRoot.dataset.lang === "zh" ? "zh" : "en"
  const zh = lang === "zh"
  const isCn = /(^|\.)miao\.biz$/i.test(window.location.hostname)
  const apiEndpoint = isCn ? "https://miao.biz/v1" : "https://my.mtty.dev/v1"
  const consoleUrl = isCn ? "https://my.miao.biz" : "https://my.mtty.dev"
  const editionName = isCn ? (zh ? "国内版" : "China") : zh ? "国际版" : "Global"

  let state = loadState()
  const params = new URLSearchParams(window.location.search)
  if ((params.get("demo") === "1" || params.get("code")) && !state.signedIn) {
    state.signedIn = true
    saveState(state)
    if (params.get("demo") === "1") {
      params.delete("demo")
      const clean = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ""}${window.location.hash}`
      window.history.replaceState(null, "", clean)
    }
  }

  const authGate = portalRoot.querySelector<HTMLElement>("[data-portal-gate]")
  const workspace = portalRoot.querySelector<HTMLElement>("[data-portal-workspace]")
  const toastEl = portalRoot.querySelector<HTMLElement>("[data-portal-toast]")

  let toastTimer: number | undefined
  const showToast = (msg: string) => {
    if (!toastEl) return
    toastEl.textContent = msg
    toastEl.hidden = false
    window.clearTimeout(toastTimer)
    toastTimer = window.setTimeout(() => {
      toastEl.hidden = true
    }, 2800)
  }

  for (const el of portalRoot.querySelectorAll<HTMLElement>("[data-edition-label]")) {
    el.textContent = editionName
  }
  for (const el of portalRoot.querySelectorAll<HTMLElement>("[data-api-endpoint]")) {
    el.textContent = apiEndpoint
  }
  for (const link of portalRoot.querySelectorAll<HTMLAnchorElement>("[data-console-link]")) {
    link.href = consoleUrl
  }

  const navButtons = portalRoot.querySelectorAll<HTMLButtonElement>("[data-portal-tab]")
  const panels = portalRoot.querySelectorAll<HTMLElement>("[data-portal-panel]")
  let activeTab = "overview"

  const setTab = (tab: string) => {
    activeTab = tab
    for (const btn of navButtons) {
      const selected = btn.dataset.portalTab === tab
      btn.setAttribute("aria-current", selected ? "page" : "false")
      btn.classList.toggle("is-active", selected)
    }
    for (const panel of panels) {
      panel.hidden = panel.dataset.portalPanel !== tab
    }
  }

  for (const btn of navButtons) {
    btn.addEventListener("click", () => {
      const next = btn.dataset.portalTab
      if (next) setTab(next)
    })
  }
  for (const jump of portalRoot.querySelectorAll<HTMLButtonElement>("[data-jump-tab]")) {
    jump.addEventListener("click", () => {
      const target = jump.dataset.jumpTab
      if (target) setTab(target)
    })
  }

  const renderAll = () => {
    if (authGate) authGate.hidden = state.signedIn
    if (workspace) workspace.hidden = !state.signedIn
    if (!state.signedIn) return

    const onlineCount = state.hosts.filter((h) => h.online).length
    const setText = (sel: string, val: string) => {
      const node = portalRoot.querySelector<HTMLElement>(sel)
      if (node) node.textContent = val
    }
    setText("[data-profile-name]", zh ? state.profile.name : "GitHub User")
    setText("[data-profile-handle]", `@${state.profile.handle}`)
    setText("[data-profile-email]", state.profile.email)
    setText("[data-kpi-hosts]", zh ? `${onlineCount} 台在线` : `${onlineCount} online`)
    setText("[data-kpi-keys]", zh ? `${state.keys.length} 个` : `${state.keys.length}`)

    // My Computers
    const hostsList = portalRoot.querySelector<HTMLElement>("[data-hosts-list]")
    if (hostsList) {
      if (state.hosts.length === 0) {
        hostsList.innerHTML = `<p class="empty">${zh ? "还没有绑定电脑。在电脑上打开 Miao 登录同一个 GitHub 账号即可出现。" : "No computers linked yet. Sign in with GitHub on Miao Desktop to add one."}</p>`
      } else {
        hostsList.innerHTML = state.hosts
          .map(
            (h) => `
            <div class="row-item">
              <div class="row-main">
                <div class="row-title">
                  <span class="status-dot ${h.online ? "is-online" : ""}" aria-hidden="true"></span>
                  <strong>${escapeHtml(h.name)}</strong>
                  <span class="tag ${h.online ? "accent" : ""}">${h.online ? (zh ? "在线" : "Online") : zh ? "离线" : "Offline"}</span>
                </div>
                <p class="row-sub">${escapeHtml(zh ? h.descZh : h.descEn)} · ${escapeHtml(zh ? h.lastSeenZh : h.lastSeenEn)}</p>
              </div>
              <div class="row-actions">
                ${
                  h.online
                    ? `<a class="btn-ghost" href="https://hub.mtty.dev" target="_blank" rel="noopener">${zh ? "远程查看 ↗" : "Open ↗"}</a>`
                    : `<button type="button" class="btn-ghost danger" data-revoke-host="${escapeHtml(h.id)}">${zh ? "删除这台电脑" : "Remove"}</button>`
                }
              </div>
            </div>`,
          )
          .join("")
      }
    }

    // API Keys
    const keysList = portalRoot.querySelector<HTMLElement>("[data-keys-list]")
    if (keysList) {
      if (state.keys.length === 0) {
        keysList.innerHTML = `<p class="empty">${zh ? "还没有创建密钥。" : "No keys created yet."}</p>`
      } else {
        keysList.innerHTML = state.keys
          .map(
            (k) => `
            <div class="row-item">
              <div class="row-main">
                <div class="row-title">
                  <strong>${escapeHtml(k.name)}</strong>
                </div>
                <p class="row-sub"><code>${escapeHtml(k.prefix)}</code> · ${zh ? "创建于 " : "Created "}${escapeHtml(k.created)} · ${escapeHtml(zh ? k.lastUsedZh : k.lastUsedEn)}</p>
              </div>
              <div class="row-actions">
                <button type="button" class="btn-ghost danger" data-revoke-key="${escapeHtml(k.id)}">${zh ? "删除" : "Delete"}</button>
              </div>
            </div>`,
          )
          .join("")
      }
    }

    // Signed-in devices
    const sessionsList = portalRoot.querySelector<HTMLElement>("[data-sessions-list]")
    if (sessionsList) {
      sessionsList.innerHTML = state.sessions
        .map(
          (s) => `
          <div class="row-item">
            <div class="row-main">
              <div class="row-title">
                <strong>${escapeHtml(zh ? s.deviceZh : s.deviceEn)}</strong>
                ${s.current ? `<span class="tag active">${zh ? "当前设备" : "Current"}</span>` : ""}
              </div>
              <p class="row-sub">${escapeHtml(zh ? s.locationZh : s.locationEn)} · ${escapeHtml(zh ? s.activeZh : s.activeEn)}</p>
            </div>
            <div class="row-actions">
              ${
                s.current
                  ? ""
                  : `<button type="button" class="btn-ghost danger" data-revoke-session="${escapeHtml(s.id)}">${zh ? "退出这台设备" : "Log out"}</button>`
              }
            </div>
          </div>`,
        )
        .join("")
    }

    const modelSel = portalRoot.querySelector<HTMLSelectElement>("[data-pref-model]")
    const effortSel = portalRoot.querySelector<HTMLSelectElement>("[data-pref-effort]")
    if (modelSel) modelSel.value = state.prefs.defaultModel
    if (effortSel) effortSel.value = state.prefs.reasoningEffort

    setTab(activeTab)
  }

  for (const btn of portalRoot.querySelectorAll<HTMLButtonElement>("[data-enter-preview]")) {
    btn.addEventListener("click", () => {
      state.signedIn = true
      saveState(state)
      renderAll()
    })
  }

  for (const btn of portalRoot.querySelectorAll<HTMLButtonElement>("[data-sign-out]")) {
    btn.addEventListener("click", () => {
      state.signedIn = false
      saveState(state)
      renderAll()
      showToast(zh ? "已退出登录" : "Logged out")
    })
  }

  const keyForm = portalRoot.querySelector<HTMLFormElement>("[data-create-key-form]")
  const keyReveal = portalRoot.querySelector<HTMLElement>("[data-new-key-banner]")
  const keyRevealCode = portalRoot.querySelector<HTMLElement>("[data-new-key-value]")
  keyForm?.addEventListener("submit", (event) => {
    event.preventDefault()
    const formData = new FormData(keyForm)
    const name = String(formData.get("keyName") ?? "").trim()
    if (!name) return
    const generated = randomSecretKey()
    const d = new Date()
    const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
    state.keys.unshift({
      id: `key_${Date.now()}`,
      name,
      prefix: generated.prefix,
      created: today,
      lastUsedZh: "尚未使用",
      lastUsedEn: "Never used",
    })
    saveState(state)
    keyForm.reset()
    if (keyReveal && keyRevealCode) {
      keyRevealCode.textContent = generated.full
      keyReveal.hidden = false
    }
    renderAll()
    showToast(zh ? `已创建密钥「${name}」` : `Created key "${name}"`)
  })

  portalRoot.addEventListener("click", (event) => {
    const target = event.target as HTMLElement
    const copyBtn = target.closest<HTMLButtonElement>("[data-copy-text]")
    if (copyBtn) {
      const value =
        copyBtn.dataset.copyText === "__NEW_KEY__"
          ? keyRevealCode?.textContent ?? ""
          : copyBtn.dataset.copyText === "__ENDPOINT__"
            ? apiEndpoint
            : copyBtn.dataset.copyText ?? ""
      if (value) {
        navigator.clipboard?.writeText(value).catch(() => {})
        showToast(zh ? "已复制" : "Copied")
      }
      return
    }

    const revokeHost = target.closest<HTMLButtonElement>("[data-revoke-host]")
    if (revokeHost) {
      const id = revokeHost.dataset.revokeHost
      state.hosts = state.hosts.filter((h) => h.id !== id)
      saveState(state)
      renderAll()
      showToast(zh ? "已删除这台电脑" : "Computer removed")
      return
    }

    const revokeKey = target.closest<HTMLButtonElement>("[data-revoke-key]")
    if (revokeKey) {
      const id = revokeKey.dataset.revokeKey
      state.keys = state.keys.filter((k) => k.id !== id)
      saveState(state)
      renderAll()
      showToast(zh ? "已删除密钥" : "Key deleted")
      return
    }

    const revokeSession = target.closest<HTMLButtonElement>("[data-revoke-session]")
    if (revokeSession) {
      const id = revokeSession.dataset.revokeSession
      state.sessions = state.sessions.filter((s) => s.id !== id)
      saveState(state)
      renderAll()
      showToast(zh ? "已退出这台设备" : "Device logged out")
    }
  })

  portalRoot.querySelector<HTMLButtonElement>("[data-revoke-all-sessions]")?.addEventListener("click", () => {
    state.sessions = state.sessions.filter((s) => s.current)
    saveState(state)
    renderAll()
    showToast(zh ? "已退出其他所有设备" : "Logged out other devices")
  })

  portalRoot.querySelector<HTMLSelectElement>("[data-pref-model]")?.addEventListener("change", (event) => {
    state.prefs.defaultModel = (event.target as HTMLSelectElement).value
    saveState(state)
    showToast(zh ? "已保存默认模型" : "Default model saved")
  })
  portalRoot.querySelector<HTMLSelectElement>("[data-pref-effort]")?.addEventListener("change", (event) => {
    state.prefs.reasoningEffort = (event.target as HTMLSelectElement).value
    saveState(state)
    showToast(zh ? "已保存思考深度" : "Thinking depth saved")
  })

  portalRoot.querySelector<HTMLButtonElement>("[data-export-account]")?.addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = isCn ? "miao-biz-account.json" : "mtty-dev-account.json"
    a.click()
    URL.revokeObjectURL(url)
    showToast(zh ? "已导出账号数据" : "Account data exported")
  })

  renderAll()
}
