// Client controller for the GitHub-only Account Management Portal (/account).
// Keeps all state in localStorage for instant interactive preview while linking
// directly to the live Hub OAuth service (hub.mtty.dev) and gateway console
// (my.miao.biz on China Mainland / my.mtty.dev on Global).

interface StoredHost {
  id: string
  name: string
  platform: string
  fingerprint: string
  online: boolean
  lastSeenZh: string
  lastSeenEn: string
}

interface StoredKey {
  id: string
  name: string
  prefix: string
  scope: "all" | "inference"
  created: string
  lastUsedZh: string
  lastUsedEn: string
}

interface StoredSession {
  id: string
  device: string
  client: string
  locationZh: string
  locationEn: string
  current: boolean
  activeZh: string
  activeEn: string
}

interface StoredAudit {
  time: string
  eventZh: string
  eventEn: string
  detail: string
}

interface PortalState {
  signedIn: boolean
  profile: {
    name: string
    handle: string
    email: string
    planZh: string
    planEn: string
    connectedSince: string
  }
  hosts: StoredHost[]
  keys: StoredKey[]
  sessions: StoredSession[]
  audits: StoredAudit[]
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
      name: "GitHub Developer",
      handle: "mttydev-user",
      email: "developer@users.noreply.github.com",
      planZh: "Pro 开发者计划",
      planEn: "Pro Developer Plan",
      connectedSince: "2026-11-18",
    },
    hosts: [
      {
        id: "host_win_main",
        name: "DEV-WIN",
        platform: "Windows 11 · x64 · miao 0.5.39",
        fingerprint: "SHA256:9f2a…c81e",
        online: true,
        lastSeenZh: "在线 · 实时中继",
        lastSeenEn: "Online · live relay",
      },
      {
        id: "host_linux_build",
        name: "linux-build-01",
        platform: "Ubuntu 24.04 · x64 · mtty 0.3.24",
        fingerprint: "SHA256:4b71…a03d",
        online: true,
        lastSeenZh: "在线 · 3 个终端会话",
        lastSeenEn: "Online · 3 active panes",
      },
      {
        id: "host_mac_laptop",
        name: "MacBook-Pro",
        platform: "macOS 15 · arm64 · miao 0.5.39",
        fingerprint: "SHA256:7d19…f420",
        online: false,
        lastSeenZh: "离线 · 2 天前",
        lastSeenEn: "Offline · 2 days ago",
      },
    ],
    keys: [
      {
        id: "key_default_cli",
        name: "miao-cli-workstation",
        prefix: "sk-miao-8f4a…29c1",
        scope: "all",
        created: "2026-12-01",
        lastUsedZh: "12 分钟前",
        lastUsedEn: "12 mins ago",
      },
      {
        id: "key_desktop_app",
        name: "miao-desktop-app",
        prefix: "sk-miao-3c9e…7b04",
        scope: "inference",
        created: "2026-12-14",
        lastUsedZh: "今天 11:40",
        lastUsedEn: "Today 11:40",
      },
    ],
    sessions: [
      {
        id: "sess_web_current",
        device: "Chrome · Web Console",
        client: "GitHub OAuth",
        locationZh: "上海 · 当前会话",
        locationEn: "Shanghai · Current session",
        current: true,
        activeZh: "刚刚",
        activeEn: "Just now",
      },
      {
        id: "sess_desktop",
        device: "Miao Desktop · Windows",
        client: "OAuth Device Grant",
        locationZh: "上海",
        locationEn: "Shanghai",
        current: false,
        activeZh: "18 分钟前",
        activeEn: "18 mins ago",
      },
      {
        id: "sess_ios",
        device: "Miao Remote · iOS",
        client: "E2EE Keychain Grant",
        locationZh: "上海",
        locationEn: "Shanghai",
        current: false,
        activeZh: "1 小时前",
        activeEn: "1 hour ago",
      },
    ],
    audits: [
      {
        time: "2026-12-20 13:20",
        eventZh: "GitHub OAuth 会话验证",
        eventEn: "GitHub OAuth session verified",
        detail: "provider=github · scope=read:user,user:email",
      },
      {
        time: "2026-12-20 11:42",
        eventZh: "远程主机在线心跳",
        eventEn: "Remote host heartbeat online",
        detail: "host=DEV-WIN · relay=e2ee",
      },
      {
        time: "2026-12-19 21:08",
        eventZh: "创建 API 密钥",
        eventEn: "API key created",
        detail: "name=miao-desktop-app · scope=inference",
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
    return {
      ...base,
      ...parsed,
      profile: { ...base.profile, ...(parsed.profile ?? {}) },
      prefs: { ...base.prefs, ...(parsed.prefs ?? {}) },
      hosts: Array.isArray(parsed.hosts) ? parsed.hosts : base.hosts,
      keys: Array.isArray(parsed.keys) ? parsed.keys : base.keys,
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : base.sessions,
      audits: Array.isArray(parsed.audits) ? parsed.audits : base.audits,
    }
  } catch {
    return defaultState()
  }
}

function saveState(state: PortalState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Private browsing or quota full; keep running in memory.
  }
  window.dispatchEvent(new CustomEvent("mtty-account-change"))
}

function nowStamp(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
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
  const editionName = isCn
    ? zh
      ? "国内版 · miao.biz"
      : "China Mainland · miao.biz"
    : zh
      ? "国际版 · mtty.dev"
      : "Global · mtty.dev"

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
    }, 3200)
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

  const renderAll = () => {
    if (authGate) authGate.hidden = state.signedIn
    if (workspace) workspace.hidden = !state.signedIn
    if (!state.signedIn) return

    // Profile & KPIs
    const onlineCount = state.hosts.filter((h) => h.online).length
    const setText = (sel: string, val: string) => {
      const node = portalRoot.querySelector<HTMLElement>(sel)
      if (node) node.textContent = val
    }
    setText("[data-profile-name]", state.profile.name)
    setText("[data-profile-handle]", `@${state.profile.handle}`)
    setText("[data-profile-email]", state.profile.email)
    setText("[data-profile-plan]", zh ? state.profile.planZh : state.profile.planEn)
    setText("[data-kpi-hosts]", `${onlineCount} / ${state.hosts.length}`)
    setText("[data-kpi-keys]", String(state.keys.length))
    setText("[data-kpi-sessions]", String(state.sessions.length))

    // Hosts list
    const hostsList = portalRoot.querySelector<HTMLElement>("[data-hosts-list]")
    if (hostsList) {
      if (state.hosts.length === 0) {
        hostsList.innerHTML = `<p class="empty">${zh ? "暂无已绑定电脑，请在终端运行 miao remote login 绑定。" : "No computers linked yet. Run miao remote login on a machine to connect."}</p>`
      } else {
        hostsList.innerHTML = state.hosts
          .map(
            (h) => `
            <div class="row-item">
              <div class="row-main">
                <div class="row-title">
                  <span class="status-dot ${h.online ? "is-online" : ""}" aria-hidden="true"></span>
                  <strong>${escapeHtml(h.name)}</strong>
                  <span class="tag">${h.online ? (zh ? "在线" : "Online") : zh ? "离线" : "Offline"}</span>
                </div>
                <p class="row-sub">${escapeHtml(h.platform)} · <code>${escapeHtml(h.fingerprint)}</code></p>
              </div>
              <div class="row-actions">
                <span class="row-meta">${escapeHtml(zh ? h.lastSeenZh : h.lastSeenEn)}</span>
                ${
                  h.online
                    ? `<a class="btn-ghost" href="https://hub.mtty.dev" target="_blank" rel="noopener">${zh ? "控制台" : "Manage"}</a>`
                    : `<button type="button" class="btn-ghost danger" data-revoke-host="${escapeHtml(h.id)}">${zh ? "移除" : "Remove"}</button>`
                }
              </div>
            </div>`,
          )
          .join("")
      }
    }

    // Keys list
    const keysList = portalRoot.querySelector<HTMLElement>("[data-keys-list]")
    if (keysList) {
      if (state.keys.length === 0) {
        keysList.innerHTML = `<p class="empty">${zh ? "暂无 API 密钥，点击上方新建一个。" : "No API keys yet. Create one above."}</p>`
      } else {
        keysList.innerHTML = state.keys
          .map(
            (k) => `
            <div class="row-item">
              <div class="row-main">
                <div class="row-title">
                  <strong>${escapeHtml(k.name)}</strong>
                  <span class="tag">${k.scope === "all" ? (zh ? "全权限" : "All models") : zh ? "仅推理" : "Inference only"}</span>
                </div>
                <p class="row-sub"><code>${escapeHtml(k.prefix)}</code> · ${zh ? "创建于" : "Created"} ${escapeHtml(k.created)}</p>
              </div>
              <div class="row-actions">
                <span class="row-meta">${zh ? "最近使用：" : "Last used: "}${escapeHtml(zh ? k.lastUsedZh : k.lastUsedEn)}</span>
                <button type="button" class="btn-ghost danger" data-revoke-key="${escapeHtml(k.id)}">${zh ? "吊销" : "Revoke"}</button>
              </div>
            </div>`,
          )
          .join("")
      }
    }

    // Sessions list
    const sessionsList = portalRoot.querySelector<HTMLElement>("[data-sessions-list]")
    if (sessionsList) {
      sessionsList.innerHTML = state.sessions
        .map(
          (s) => `
          <div class="row-item">
            <div class="row-main">
              <div class="row-title">
                <strong>${escapeHtml(s.device)}</strong>
                ${s.current ? `<span class="tag active">${zh ? "当前设备" : "Current"}</span>` : ""}
              </div>
              <p class="row-sub">${escapeHtml(s.client)} · ${escapeHtml(zh ? s.locationZh : s.locationEn)}</p>
            </div>
            <div class="row-actions">
              <span class="row-meta">${escapeHtml(zh ? s.activeZh : s.activeEn)}</span>
              ${
                s.current
                  ? ""
                  : `<button type="button" class="btn-ghost danger" data-revoke-session="${escapeHtml(s.id)}">${zh ? "下线" : "Revoke"}</button>`
              }
            </div>
          </div>`,
        )
        .join("")
    }

    // Audit list
    const auditList = portalRoot.querySelector<HTMLElement>("[data-audit-list]")
    if (auditList) {
      auditList.innerHTML = state.audits
        .slice(0, 8)
        .map(
          (a) => `
          <div class="audit-row">
            <span class="audit-time">${escapeHtml(a.time)}</span>
            <strong>${escapeHtml(zh ? a.eventZh : a.eventEn)}</strong>
            <code>${escapeHtml(a.detail)}</code>
          </div>`,
        )
        .join("")
    }

    // Preferences controls
    const modelSel = portalRoot.querySelector<HTMLSelectElement>("[data-pref-model]")
    const effortSel = portalRoot.querySelector<HTMLSelectElement>("[data-pref-effort]")
    if (modelSel) modelSel.value = state.prefs.defaultModel
    if (effortSel) effortSel.value = state.prefs.reasoningEffort

    setTab(activeTab)
  }

  // GitHub sign-in preview trigger (enters the interactive console)
  for (const btn of portalRoot.querySelectorAll<HTMLButtonElement>("[data-enter-preview]")) {
    btn.addEventListener("click", () => {
      state.signedIn = true
      state.audits.unshift({
        time: nowStamp(),
        eventZh: "进入账号管理面板",
        eventEn: "Entered account portal",
        detail: `edition=${isCn ? "miao.biz" : "mtty.dev"} · auth=github`,
      })
      saveState(state)
      renderAll()
      showToast(zh ? "已进入账号管理面板（本地预览模式，真实数据请前往 GitHub OAuth 控制台）" : "Entered Account Console (local preview; use GitHub OAuth Hub for live sync)")
    })
  }

  // Sign out
  for (const btn of portalRoot.querySelectorAll<HTMLButtonElement>("[data-sign-out]")) {
    btn.addEventListener("click", () => {
      state.signedIn = false
      saveState(state)
      renderAll()
      showToast(zh ? "已退出当前网页会话" : "Signed out of web console")
    })
  }

  // Create API key
  const keyForm = portalRoot.querySelector<HTMLFormElement>("[data-create-key-form]")
  const keyReveal = portalRoot.querySelector<HTMLElement>("[data-new-key-banner]")
  const keyRevealCode = portalRoot.querySelector<HTMLElement>("[data-new-key-value]")
  keyForm?.addEventListener("submit", (event) => {
    event.preventDefault()
    const formData = new FormData(keyForm)
    const name = String(formData.get("keyName") ?? "").trim()
    const scope = formData.get("keyScope") === "inference" ? "inference" : "all"
    if (!name) return
    const generated = randomSecretKey()
    const d = new Date()
    const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
    state.keys.unshift({
      id: `key_${Date.now()}`,
      name,
      prefix: generated.prefix,
      scope,
      created: today,
      lastUsedZh: "尚未使用",
      lastUsedEn: "Never used",
    })
    state.audits.unshift({
      time: nowStamp(),
      eventZh: "新建 API 密钥",
      eventEn: "Created API key",
      detail: `name=${name} · scope=${scope}`,
    })
    saveState(state)
    keyForm.reset()
    if (keyReveal && keyRevealCode) {
      keyRevealCode.textContent = generated.full
      keyReveal.hidden = false
    }
    renderAll()
    showToast(zh ? `已创建密钥「${name}」` : `Created API key "${name}"`)
  })

  // Copy helper buttons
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
        showToast(zh ? "已复制到剪贴板" : "Copied to clipboard")
      }
      return
    }

    const revokeHost = target.closest<HTMLButtonElement>("[data-revoke-host]")
    if (revokeHost) {
      const id = revokeHost.dataset.revokeHost
      const host = state.hosts.find((h) => h.id === id)
      state.hosts = state.hosts.filter((h) => h.id !== id)
      if (host) {
        state.audits.unshift({
          time: nowStamp(),
          eventZh: "移除离线电脑",
          eventEn: "Removed offline host",
          detail: `host=${host.name}`,
        })
      }
      saveState(state)
      renderAll()
      showToast(zh ? "已移除该离线电脑" : "Removed offline computer")
      return
    }

    const revokeKey = target.closest<HTMLButtonElement>("[data-revoke-key]")
    if (revokeKey) {
      const id = revokeKey.dataset.revokeKey
      const key = state.keys.find((k) => k.id === id)
      state.keys = state.keys.filter((k) => k.id !== id)
      if (key) {
        state.audits.unshift({
          time: nowStamp(),
          eventZh: "吊销 API 密钥",
          eventEn: "Revoked API key",
          detail: `name=${key.name}`,
        })
      }
      saveState(state)
      renderAll()
      showToast(zh ? "已吊销 API 密钥" : "API key revoked")
      return
    }

    const revokeSession = target.closest<HTMLButtonElement>("[data-revoke-session]")
    if (revokeSession) {
      const id = revokeSession.dataset.revokeSession
      const sess = state.sessions.find((s) => s.id === id)
      state.sessions = state.sessions.filter((s) => s.id !== id)
      if (sess) {
        state.audits.unshift({
          time: nowStamp(),
          eventZh: "强制下线会话",
          eventEn: "Revoked session",
          detail: `device=${sess.device}`,
        })
      }
      saveState(state)
      renderAll()
      showToast(zh ? "已下线该设备会话" : "Session revoked")
    }
  })

  // Sign out all other sessions
  portalRoot.querySelector<HTMLButtonElement>("[data-revoke-all-sessions]")?.addEventListener("click", () => {
    state.sessions = state.sessions.filter((s) => s.current)
    state.audits.unshift({
      time: nowStamp(),
      eventZh: "退出所有其他设备",
      eventEn: "Signed out all other devices",
      detail: "kept=current_session",
    })
    saveState(state)
    renderAll()
    showToast(zh ? "已退出所有其他设备" : "Signed out all other devices")
  })

  // Preferences save
  portalRoot.querySelector<HTMLSelectElement>("[data-pref-model]")?.addEventListener("change", (event) => {
    state.prefs.defaultModel = (event.target as HTMLSelectElement).value
    saveState(state)
    showToast(zh ? "已保存默认模型偏好" : "Default model preference saved")
  })
  portalRoot.querySelector<HTMLSelectElement>("[data-pref-effort]")?.addEventListener("change", (event) => {
    state.prefs.reasoningEffort = (event.target as HTMLSelectElement).value
    saveState(state)
    showToast(zh ? "已保存推理强度偏好" : "Reasoning effort preference saved")
  })

  // Export JSON
  portalRoot.querySelector<HTMLButtonElement>("[data-export-account]")?.addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = isCn ? "miao-biz-account.json" : "mtty-dev-account.json"
    a.click()
    URL.revokeObjectURL(url)
    showToast(zh ? "已导出账号配置 JSON" : "Exported account JSON")
  })

  // Reset preview data
  portalRoot.querySelector<HTMLButtonElement>("[data-reset-preview]")?.addEventListener("click", () => {
    state = { ...defaultState(), signedIn: true }
    saveState(state)
    renderAll()
    showToast(zh ? "已重置本地演示数据" : "Preview data reset")
  })

  renderAll()
}
