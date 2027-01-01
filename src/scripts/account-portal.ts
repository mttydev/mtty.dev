// Client controller for the Account Page (/account) and sign-in (/account/sign-in).
// Connects directly to hub.miao.biz (China edition) or hub.mtty.dev (Global edition)
// for real Phone (SMS code / Password) and GitHub OAuth sign-in, live host roster,
// and live sessions, while keeping a clean local preview fallback.
export {}

interface StoredHost {
  id: string
  name: string
  descZh: string
  descEn: string
  online: boolean
  lastSeenZh: string
  lastSeenEn: string
  live?: boolean
}

interface StoredKey {
  id: string
  name: string
  prefix: string
  created: string
  lastUsedZh: string
  lastUsedEn: string
  live?: boolean
}

interface TierInfo {
  mode: "early_bird" | "formal"
  level: number
  nameZh: string
  nameEn: string
  shortZh: string
  shortEn: string
  discount: number
  multiplier: number
  cumulativePaid: number
  referralProgress?: number
  nextLevel: number | null
  nextNameZh: string | null
  nextNameEn: string | null
  nextDiscount: number | null
  nextThreshold: number | null
  nextFormalThreshold: number | null
  remainingToNext: number
}

interface ReferralInfo {
  code: string
  inviteUrl: string
  inviteUrlEn?: string
  boundCode: string | null
  firstBonusDone?: boolean
  canBind: boolean
  stats: {
    invitedCount: number
    qualifiedCount: number
    progressBoostCny: number
    totalEarnedCny: number
  }
}

interface MembershipInfo {
  plan: "admin" | "cloud" | "cloud_trial" | "free"
  nameZh: string
  nameEn: string
  isAdmin: boolean
  isCloudActive: boolean
  expiresAtMs: number | null
  daysRemaining: number | null
  hostsLimit: number | null
  cloudSyncEnabled: boolean
  topupDiscount: number
  monthlyPoolCny: number
  monthlyPoolUsedCny: number
  monthlyPoolRemainingCny: number
}

interface BillingState {
  connected: boolean
  userName: string
  currency: "CNY" | "USD"
  used: number | null
  limit: number | null
  pct: number | null
  models: string[]
  tier?: TierInfo | null
  membership?: MembershipInfo | null
  referral?: ReferralInfo | null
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
  live?: boolean
}

interface PortalState {
  signedIn: boolean
  live: boolean
  billing: BillingState
  profile: {
    name: string
    handle: string
    email: string
    provider?: string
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
const TOKEN_KEY = "mtty.account.hub.token.v1"
const NEXT_URL_KEY = "mtty.account.next.v1"

function sanitizeNextPath(raw: string | null): string | null {
  if (!raw) return null
  const trimmed = raw.trim()
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return null
  try {
    const parsed = new URL(trimmed, window.location.origin)
    if (parsed.origin !== window.location.origin) return null
    return `${parsed.pathname}${parsed.search}${parsed.hash}`
  } catch {
    return null
  }
}

function captureNextParam(): string | null {
  try {
    const raw = new URLSearchParams(window.location.search).get("next")
    const safe = sanitizeNextPath(raw)
    if (safe) sessionStorage.setItem(NEXT_URL_KEY, safe)
    return safe
  } catch {
    return null
  }
}

function consumeNextUrl(): string | null {
  try {
    const fromQuery = sanitizeNextPath(new URLSearchParams(window.location.search).get("next"))
    const fromStore = sanitizeNextPath(sessionStorage.getItem(NEXT_URL_KEY))
    sessionStorage.removeItem(NEXT_URL_KEY)
    return fromQuery ?? fromStore
  } catch {
    return null
  }
}

const isCnHost = /(^|\.)miao\.biz$/i.test(window.location.hostname)
const HUB_ORIGIN = isCnHost ? "https://hub.miao.biz" : "https://hub.mtty.dev"
const API_ENDPOINT = isCnHost ? "https://miao.biz/v1" : "https://my.mtty.dev/v1"
const CONSOLE_URL = isCnHost ? "https://my.miao.biz" : "https://my.mtty.dev"
const LOGIN_CMD = isCnHost ? "miao remote login --hub https://hub.miao.biz" : "miao remote login"

function defaultState(): PortalState {
  return {
    signedIn: false,
    live: false,
    billing: {
      connected: false,
      userName: "",
      currency: isCnHost ? "CNY" : "USD",
      used: null,
      limit: null,
      pct: null,
      models: [],
    },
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
      defaultModel: "deepseek-v4-1-flash-261214",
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
      billing: { ...base.billing, ...(parsed.billing ?? {}) },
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

function getToken(): string | null {
  try {
    const persistent = localStorage.getItem(TOKEN_KEY)
    if (persistent) return persistent
    const legacy = sessionStorage.getItem(TOKEN_KEY)
    if (legacy) {
      localStorage.setItem(TOKEN_KEY, legacy)
      return legacy
    }
    return null
  } catch {
    try {
      return sessionStorage.getItem(TOKEN_KEY)
    } catch {
      return null
    }
  }
}

function setToken(token: string | null) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token)
      sessionStorage.setItem(TOKEN_KEY, token)
    } else {
      localStorage.removeItem(TOKEN_KEY)
      sessionStorage.removeItem(TOKEN_KEY)
    }
  } catch {
    try {
      if (token) sessionStorage.setItem(TOKEN_KEY, token)
      else sessionStorage.removeItem(TOKEN_KEY)
    } catch {
      // Ignore storage errors.
    }
  }
}

function isHubAuthRejection(err: unknown): boolean {
  const code = err instanceof Error ? err.message.trim().toLowerCase() : ""
  return (
    code === "http_401" ||
    code === "http_403" ||
    code === "unauthorized" ||
    code === "invalid_session" ||
    code === "session_expired" ||
    code === "invalid_token"
  )
}

async function hubFetch<T>(path: string, opts: RequestInit = {}): Promise<T> {
  const token = getToken()
  const headers = new Headers(opts.headers)
  if (token) headers.set("Authorization", `Bearer ${token}`)
  if (opts.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json")
  const res = await fetch(`${HUB_ORIGIN}${path}`, { ...opts, headers })
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>
  if (!res.ok) {
    const code = typeof data.code === "string" ? data.code : `http_${res.status}`
    throw new Error(code)
  }
  return data as T
}

async function startGithubOAuth(portalHref: string, zh: boolean, errorEl: HTMLElement | null, btn: HTMLButtonElement) {
  const label = btn.querySelector<HTMLElement>("[data-github-label]")
  const originalText = label?.textContent ?? ""
  btn.disabled = true
  if (errorEl) errorEl.hidden = true
  if (label) label.textContent = zh ? "正在跳转 GitHub…" : "Redirecting to GitHub…"

  try {
    captureNextParam()
    const callbackURL = `${window.location.origin}${portalHref}`
    const data = await hubFetch<{ url?: string }>("/api/auth/sign-in/social", {
      method: "POST",
      body: JSON.stringify({ provider: "github", callbackURL }),
    })
    if (data.url) {
      window.location.assign(data.url)
      return
    }
    throw new Error("missing_url")
  } catch (err) {
    const code = err instanceof Error ? err.message : ""
    if (errorEl) {
      errorEl.textContent =
        code === "invalid_provider"
          ? zh
            ? "当前节点的 GitHub OAuth 尚未配置密钥，请稍后再试或点下方预览账号页面。"
            : "GitHub OAuth credentials are not configured on this hub yet."
          : zh
            ? `发起 GitHub 登录失败（${code || "网络异常"}），请检查网络后重试。`
            : `Failed to start GitHub sign-in (${code || "network error"}). Please retry.`
      errorEl.hidden = false
    }
    btn.disabled = false
    if (label) label.textContent = originalText
  }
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

function formatRelativeTime(ms: number, zh: boolean): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000))
  if (diffSec < 60) return zh ? "刚刚" : "Just now"
  if (diffSec < 3600) return zh ? `${Math.floor(diffSec / 60)} 分钟前` : `${Math.floor(diffSec / 60)}m ago`
  if (diffSec < 86400) return zh ? `${Math.floor(diffSec / 3600)} 小时前` : `${Math.floor(diffSec / 3600)}h ago`
  return zh ? `${Math.floor(diffSec / 86400)} 天前` : `${Math.floor(diffSec / 86400)}d ago`
}

function maskPhone(raw: string): string {
  const digits = raw.replace(/^\+86/, "")
  if (/^1[3-9]\d{9}$/.test(digits)) return `${digits.slice(0, 3)}****${digits.slice(7)}`
  if (raw.startsWith("+") && raw.length >= 8) return `${raw.slice(0, 4)}****${raw.slice(-4)}`
  return raw
}

function authErrorText(code: string, zh: boolean): string {
  const mapZh: Record<string, string> = {
    sms_not_configured: "暂无法通过短信验证码登录（运营商实名报备审核中），请使用「邮箱登录 / 注册」、「手机号 + 密码」或 GitHub 登录。",
    sms_cooldown: "验证码发送过于频繁，请 60 秒后再试。",
    sms_rate_limited: "今日验证码请求次数已达上限，请稍后再试。",
    sms_send_failed: "短信发送失败，请稍后重试。",
    email_not_configured: "当前节点尚未开启邮箱验证码服务，请改用 GitHub 登录。",
    email_cooldown: "邮件验证码发送过于频繁，请 60 秒后再试。",
    email_rate_limited: "该邮箱请求验证码次数过多，请稍后再试。",
    email_send_failed: "验证邮件发送失败，请检查邮箱地址是否正确后重试。",
    invalid_email: "请输入正确的邮箱地址（例如 name@qq.com）。",
    email_already_registered: "该邮箱已注册，请直接密码登录或使用邮箱验证码登录。",
    invalid_code: "验证码错误或已过期，请重新获取。",
    invalid_credentials: "账号或密码错误。",
    phone_already_registered: "该手机号已注册，请直接密码登录或使用验证码登录。",
    weak_password: "密码长度需为 8–128 位。",
    invalid_phone: "请输入正确的手机号（国内 11 位或含国际区号如 +852...）。",
    code_required: "请先输入 6 位验证码。",
    registration_closed: "当前站点暂未开放新账号注册。",
    invitation_unusable: "当前站点需要邀请码才能注册。",
    access_denied: "你已取消 GitHub 授权登录，如需登录请重试。",
    exchange_failed: "GitHub 登录回调校验失败，请重试。",
    sign_in_failed: "GitHub 登录失败，请稍后重试。",
    invalid_request: "登录请求无效或已过期，请重新发起登录。",
  }
  const mapEn: Record<string, string> = {
    sms_not_configured: "SMS verification sign-in is temporarily unavailable while carrier verification is pending. Please use Email, Phone + Password, or GitHub.",
    sms_cooldown: "Please wait 60 seconds before requesting another code.",
    sms_rate_limited: "Too many SMS requests. Please try again later.",
    sms_send_failed: "Failed to send SMS code. Please try again.",
    email_not_configured: "Email verification is not enabled on this hub yet.",
    email_cooldown: "Please wait 60 seconds before requesting another email code.",
    email_rate_limited: "Too many email verification requests. Please try again later.",
    email_send_failed: "Failed to send verification email. Please check the address and retry.",
    invalid_email: "Please enter a valid email address.",
    email_already_registered: "This email is already registered. Try logging in instead.",
    invalid_code: "Invalid or expired verification code.",
    invalid_credentials: "Incorrect email/phone or password.",
    phone_already_registered: "This phone number is already registered. Try logging in instead.",
    weak_password: "Password must be 8–128 characters.",
    invalid_phone: "Please enter a valid phone number.",
    code_required: "Please enter the 6-digit verification code.",
    registration_closed: "Registration is currently closed.",
    invitation_unusable: "An invitation code is required to register.",
    access_denied: "GitHub sign-in was cancelled. Please try again if you'd like to continue.",
    exchange_failed: "Failed to verify GitHub sign-in callback. Please try again.",
    sign_in_failed: "GitHub sign-in failed. Please try again.",
    invalid_request: "Invalid or expired sign-in request. Please try again.",
  }
  return (zh ? mapZh[code] : mapEn[code]) ?? (zh ? `操作失败（${code || "网络异常"}），请稍后重试。` : `Sign-in failed (${code || "network error"}).`)
}

function bindAuthWidget(
  root: HTMLElement,
  zh: boolean,
  portalHref: string,
  onSignedIn: (token: string) => void,
) {
  const widget = root.querySelector<HTMLElement>("[data-auth-widget]")
  if (!widget) return

  const errEl = widget.querySelector<HTMLElement>("[data-auth-error]")
  const noticeEl = widget.querySelector<HTMLElement>("[data-auth-notice]")
  const authTabs = widget.querySelectorAll<HTMLButtonElement>("[data-auth-tab]")
  const emailForm = widget.querySelector<HTMLFormElement>("[data-email-form]")
  const emailCodeRow = widget.querySelector<HTMLElement>("[data-email-code-row]")
  const emailPwdRow = widget.querySelector<HTMLElement>("[data-email-password-row]")
  const emailHintEl = widget.querySelector<HTMLElement>("[data-email-hint]")
  const emailSubmitBtn = widget.querySelector<HTMLButtonElement>("[data-email-submit]")
  const sendEmailBtn = widget.querySelector<HTMLButtonElement>("[data-send-email-code]")
  const emailSwitches = widget.querySelector<HTMLElement>("[data-email-switches]")

  const phonePane = widget.querySelector<HTMLElement>("[data-phone-pane]")
  const smsHintEl = widget.querySelector<HTMLElement>("[data-sms-hint]")
  const codeForm = widget.querySelector<HTMLFormElement>("[data-phone-code-form]")
  const pwdForm = widget.querySelector<HTMLFormElement>("[data-phone-password-form]")
  const regSmsRow = widget.querySelector<HTMLElement>("[data-register-sms-row]")
  const pwdSubmitBtn = widget.querySelector<HTMLButtonElement>("[data-phone-pwd-submit]")
  const pwdModeToggle = widget.querySelector<HTMLButtonElement>("[data-pwd-mode-toggle]")
  const sendSmsBtn = widget.querySelector<HTMLButtonElement>("[data-send-sms-code]")
  const sendRegBtn = widget.querySelector<HTMLButtonElement>("[data-send-register-code]")
  const phoneSmsSep = widget.querySelector<HTMLElement>("[data-phone-sms-sep]")
  const phoneSubToggles = widget.querySelectorAll<HTMLButtonElement>("[data-phone-sub-toggle]")
  const ghBtn = widget.querySelector<HTMLButtonElement>("[data-github-signin]")

  let emailCodeEnabled = true
  let smsEnabled = false
  type EmailMode = "login" | "register" | "code" | "reset"
  let emailMode: EmailMode = emailForm?.dataset.emailMode === "register" ? "register" : "login"
  let pwdAction: "login" | "register" = pwdForm?.dataset.pwdAction === "register" ? "register" : "login"

  const showErr = (msg: string) => {
    if (noticeEl) noticeEl.hidden = true
    if (!errEl) return
    errEl.textContent = msg
    errEl.hidden = false
  }
  const showNotice = (msg: string) => {
    if (errEl) errEl.hidden = true
    if (!noticeEl) return
    noticeEl.textContent = msg
    noticeEl.hidden = false
  }
  const clearFeedback = () => {
    if (errEl) errEl.hidden = true
    if (noticeEl) noticeEl.hidden = true
  }

  const syncEmailMode = () => {
    if (!emailForm) return
    emailForm.dataset.emailMode = emailMode
    const needsCode = emailMode === "code" || emailMode === "reset" || (emailMode === "register" && emailCodeEnabled)
    const needsPwd = emailMode !== "code"
    if (emailCodeRow) emailCodeRow.hidden = !needsCode
    const codeInput = emailCodeRow?.querySelector<HTMLInputElement>("input[name='code']")
    if (codeInput) codeInput.required = needsCode
    if (emailPwdRow) emailPwdRow.hidden = !needsPwd
    const pwdInput = emailPwdRow?.querySelector<HTMLInputElement>("input[name='password']")
    if (pwdInput) {
      pwdInput.required = needsPwd
      pwdInput.autocomplete = emailMode === "login" ? "current-password" : "new-password"
      pwdInput.placeholder =
        emailMode === "reset"
          ? zh
            ? "请输入新密码（至少 8 位）"
            : "New password (min 8 chars)"
          : emailMode === "register"
            ? zh
              ? "请设置密码（至少 8 位）"
              : "Set password (min 8 chars)"
            : zh
              ? "请输入密码"
              : "Password"
    }
    if (emailSubmitBtn) {
      emailSubmitBtn.textContent =
        emailMode === "register"
          ? zh
            ? "邮箱注册并登录"
            : "Create account"
          : emailMode === "code"
            ? zh
              ? "邮箱验证码登录 / 注册"
              : "Continue with email code"
            : emailMode === "reset"
              ? zh
                ? "重置密码"
                : "Reset password"
              : zh
                ? "邮箱密码登录"
                : "Log in with email"
    }
    if (emailSwitches) {
      const links: Array<{ mode: EmailMode; label: string }> =
        emailMode === "login"
          ? [
              ...(emailCodeEnabled ? [{ mode: "code" as const, label: zh ? "验证码免密登录" : "Email code login" }] : []),
              { mode: "register", label: zh ? "注册新账号" : "Create account" },
              ...(emailCodeEnabled ? [{ mode: "reset" as const, label: zh ? "忘记密码" : "Reset password" }] : []),
            ]
          : emailMode === "register"
            ? [
                { mode: "login", label: zh ? "已有账号？密码登录" : "Log in with password" },
                ...(emailCodeEnabled ? [{ mode: "code" as const, label: zh ? "验证码免密登录" : "Email code login" }] : []),
              ]
            : emailMode === "code"
              ? [
                  { mode: "login", label: zh ? "改用密码登录" : "Use password" },
                  { mode: "register", label: zh ? "设置密码注册" : "Register with password" },
                ]
              : [{ mode: "login", label: zh ? "返回密码登录" : "Back to login" }]
      emailSwitches.innerHTML = links
        .map(
          (item, i) =>
            `${i > 0 ? '<span class="sep" aria-hidden="true">·</span>' : ""}<button type="button" class="inline-switch" data-email-mode-btn="${item.mode}">${item.label}</button>`,
        )
        .join("")
    }
  }

  emailSwitches?.addEventListener("click", (event) => {
    const btn = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-email-mode-btn]")
    const next = btn?.dataset.emailModeBtn as EmailMode | undefined
    if (!next) return
    clearFeedback()
    emailMode = next
    syncEmailMode()
  })

  const syncPwdMode = () => {
    if (!pwdForm) return
    pwdForm.dataset.pwdAction = pwdAction
    const isReg = pwdAction === "register"
    if (regSmsRow) regSmsRow.hidden = !(isReg && smsEnabled)
    const regCodeInput = regSmsRow?.querySelector<HTMLInputElement>("input[name='code']")
    if (regCodeInput) regCodeInput.required = isReg && smsEnabled
    if (pwdSubmitBtn) {
      pwdSubmitBtn.textContent = zh
        ? isReg
          ? "手机号注册并登录"
          : "手机号密码登录"
        : isReg
          ? "Create with phone"
          : "Log in with phone"
    }
    if (pwdModeToggle) {
      pwdModeToggle.textContent = zh
        ? isReg
          ? "已有手机号账号？密码登录"
          : "还没有手机号账号？立即注册"
        : isReg
          ? "Log in with phone"
          : "Create phone account"
    }
  }

  const setPrimaryTab = (tab: "email" | "phone") => {
    clearFeedback()
    for (const btn of authTabs) {
      const active = btn.dataset.authTab === tab
      btn.classList.toggle("is-active", active)
      btn.setAttribute("aria-selected", active ? "true" : "false")
    }
    if (emailForm) emailForm.hidden = tab !== "email"
    if (phonePane) phonePane.hidden = tab !== "phone"
  }

  const setPhoneSub = (sub: "code" | "password", preserveFeedback = false) => {
    if (!preserveFeedback) clearFeedback()
    if (codeForm) codeForm.hidden = sub !== "code"
    if (pwdForm) pwdForm.hidden = sub !== "password"
  }

  for (const btn of authTabs) {
    btn.addEventListener("click", () => {
      setPrimaryTab(btn.dataset.authTab === "phone" ? "phone" : "email")
    })
  }

  for (const btn of phoneSubToggles) {
    btn.addEventListener("click", () => {
      setPhoneSub(btn.dataset.phoneSubToggle === "code" ? "code" : "password")
    })
  }

  pwdModeToggle?.addEventListener("click", () => {
    clearFeedback()
    pwdAction = pwdAction === "login" ? "register" : "login"
    syncPwdMode()
  })

  const startCountdown = (btn: HTMLButtonElement, seconds: number) => {
    let left = seconds
    const defaultLabel = zh ? "获取验证码" : "Send code"
    btn.disabled = true
    btn.textContent = `${left}s`
    const timer = window.setInterval(() => {
      left -= 1
      if (left <= 0) {
        window.clearInterval(timer)
        btn.disabled = false
        btn.textContent = defaultLabel
      } else {
        btn.textContent = `${left}s`
      }
    }, 1000)
  }

  sendEmailBtn?.addEventListener("click", () => {
    clearFeedback()
    const emailInput = emailForm?.querySelector<HTMLInputElement>("input[name='email']") ?? null
    const email = emailInput?.value.trim() ?? ""
    if (!email) {
      showErr(zh ? "请先输入邮箱地址。" : "Please enter your email address first.")
      emailInput?.focus()
      return
    }
    const purpose = emailMode === "register" ? "register" : emailMode === "reset" ? "reset" : "login"
    const prev = sendEmailBtn.textContent ?? ""
    sendEmailBtn.disabled = true
    sendEmailBtn.textContent = zh ? "发送中…" : "Sending…"
    void hubFetch<{ cooldown?: number }>("/api/auth/email/send-code", {
      method: "POST",
      body: JSON.stringify({ email, purpose }),
    })
      .then((res) => {
        startCountdown(sendEmailBtn, res.cooldown ?? 60)
        showNotice(
          zh
            ? "验证码已发送到你的邮箱（10 分钟内有效），如未收到请检查垃圾箱。"
            : "Verification code sent to your email (valid for 10 minutes).",
        )
      })
      .catch((err) => {
        sendEmailBtn.disabled = false
        sendEmailBtn.textContent = prev
        showErr(authErrorText(err instanceof Error ? err.message : "", zh))
      })
  })

  emailForm?.addEventListener("submit", (event) => {
    event.preventDefault()
    clearFeedback()
    const fd = new FormData(emailForm)
    const email = String(fd.get("email") ?? "").trim()
    const password = String(fd.get("password") ?? "")
    const code = String(fd.get("code") ?? "").trim()
    if (emailSubmitBtn) emailSubmitBtn.disabled = true

    if (emailMode === "reset") {
      void hubFetch<{ ok?: boolean }>("/api/auth/email/reset-password", {
        method: "POST",
        body: JSON.stringify({ email, code, password }),
      })
        .then(() => {
          emailMode = "login"
          syncEmailMode()
          const pwdInput = emailForm.querySelector<HTMLInputElement>("input[name='password']")
          if (pwdInput) pwdInput.value = ""
          showNotice(zh ? "密码已重置，请使用新密码登录。" : "Password reset. Please log in with your new password.")
        })
        .catch((err) => {
          showErr(authErrorText(err instanceof Error ? err.message : "", zh))
        })
        .finally(() => {
          if (emailSubmitBtn) emailSubmitBtn.disabled = false
        })
      return
    }

    const endpoint =
      emailMode === "register"
        ? "/api/auth/email/register-password"
        : emailMode === "code"
          ? "/api/auth/email/login-code"
          : "/api/auth/email/login-password"
    const payload =
      emailMode === "register"
        ? { email, password, code: code || undefined, client: "web" }
        : emailMode === "code"
          ? { email, code, client: "web" }
          : { email, password, client: "web" }

    void hubFetch<{ token?: string }>(endpoint, {
      method: "POST",
      body: JSON.stringify(payload),
    })
      .then((res) => {
        if (!res.token) throw new Error("missing_token")
        onSignedIn(res.token)
      })
      .catch((err) => {
        showErr(authErrorText(err instanceof Error ? err.message : "", zh))
      })
      .finally(() => {
        if (emailSubmitBtn) emailSubmitBtn.disabled = false
      })
  })

  const requestSmsCode = async (
    phoneInput: HTMLInputElement | null,
    purpose: "login" | "register",
    btn: HTMLButtonElement,
  ) => {
    clearFeedback()
    const phone = phoneInput?.value.trim() ?? ""
    if (!phone) {
      showErr(zh ? "请先输入手机号。" : "Please enter your phone number first.")
      phoneInput?.focus()
      return
    }
    const prev = btn.textContent ?? ""
    btn.disabled = true
    btn.textContent = zh ? "发送中…" : "Sending…"
    try {
      const res = await hubFetch<{ cooldown?: number }>("/api/auth/phone/send-code", {
        method: "POST",
        body: JSON.stringify({ phone, purpose }),
      })
      startCountdown(btn, res.cooldown ?? 60)
    } catch (err) {
      btn.disabled = false
      btn.textContent = prev
      showErr(authErrorText(err instanceof Error ? err.message : "", zh))
    }
  }

  sendSmsBtn?.addEventListener("click", () => {
    const input = codeForm?.querySelector<HTMLInputElement>("input[name='phone']") ?? null
    void requestSmsCode(input, "login", sendSmsBtn)
  })

  sendRegBtn?.addEventListener("click", () => {
    const input = pwdForm?.querySelector<HTMLInputElement>("input[name='phone']") ?? null
    void requestSmsCode(input, "register", sendRegBtn)
  })

  codeForm?.addEventListener("submit", (event) => {
    event.preventDefault()
    clearFeedback()
    const fd = new FormData(codeForm)
    const phone = String(fd.get("phone") ?? "").trim()
    const code = String(fd.get("code") ?? "").trim()
    const submitBtn = codeForm.querySelector<HTMLButtonElement>("[data-phone-code-submit]")
    if (submitBtn) submitBtn.disabled = true
    void hubFetch<{ token?: string }>("/api/auth/phone/login-code", {
      method: "POST",
      body: JSON.stringify({ phone, code, client: "web" }),
    })
      .then((res) => {
        if (!res.token) throw new Error("missing_token")
        onSignedIn(res.token)
      })
      .catch((err) => {
        showErr(authErrorText(err instanceof Error ? err.message : "", zh))
      })
      .finally(() => {
        if (submitBtn) submitBtn.disabled = false
      })
  })

  pwdForm?.addEventListener("submit", (event) => {
    event.preventDefault()
    clearFeedback()
    const fd = new FormData(pwdForm)
    const phone = String(fd.get("phone") ?? "").trim()
    const password = String(fd.get("password") ?? "")
    const code = String(fd.get("code") ?? "").trim()
    const endpoint = pwdAction === "register" ? "/api/auth/phone/register-password" : "/api/auth/phone/login-password"
    const payload =
      pwdAction === "register"
        ? { phone, password, code: code || undefined, client: "web" }
        : { phone, password, client: "web" }
    if (pwdSubmitBtn) pwdSubmitBtn.disabled = true
    void hubFetch<{ token?: string }>(endpoint, {
      method: "POST",
      body: JSON.stringify(payload),
    })
      .then((res) => {
        if (!res.token) throw new Error("missing_token")
        onSignedIn(res.token)
      })
      .catch((err) => {
        showErr(authErrorText(err instanceof Error ? err.message : "", zh))
      })
      .finally(() => {
        if (pwdSubmitBtn) pwdSubmitBtn.disabled = false
      })
  })

  ghBtn?.addEventListener("click", () => {
    void startGithubOAuth(portalHref, zh, errEl, ghBtn)
  })

  // Probe hub capabilities so Email & SMS availability are reflected cleanly
  const smsSubBtn = widget.querySelector<HTMLButtonElement>("[data-phone-sub-toggle='code']")
  const applyCapabilities = (emailCode: boolean, phoneSms: boolean) => {
    emailCodeEnabled = emailCode
    smsEnabled = phoneSms
    syncEmailMode()
    syncPwdMode()
    if (emailHintEl) {
      if (!emailCode) {
        emailHintEl.textContent = zh
          ? "当前节点尚未开启邮箱验证码，可直接设置邮箱 + 密码注册。"
          : "Email verification codes are disabled on this hub; you can register with email and password directly."
        emailHintEl.hidden = false
      } else {
        emailHintEl.hidden = true
      }
    }
    if (phoneSmsSep) phoneSmsSep.hidden = !phoneSms
    if (smsSubBtn) smsSubBtn.hidden = !phoneSms
    if (!phoneSms) {
      setPhoneSub("password", true)
      if (smsHintEl) {
        smsHintEl.textContent = zh
          ? "注：短信验证码暂不可用（运营商实名报备审核中），推荐使用「邮箱」或「手机号 + 密码」登录。"
          : "Note: SMS verification is temporarily unavailable while carrier filing is pending. Use Email or Phone + Password."
        smsHintEl.hidden = false
      }
    } else if (smsHintEl) {
      smsHintEl.hidden = true
    }
  }

  const authDivider = widget.querySelector<HTMLElement>("[data-auth-divider]")
  if (emailForm || phonePane) {
    void hubFetch<{ phone?: { sms?: boolean; password?: boolean }; email?: { code?: boolean; password?: boolean } }>(
      "/api/auth/providers",
    )
      .then((info) => {
        const emailSupported = Boolean(info.email?.password || info.email?.code)
        if (emailForm) emailForm.hidden = !emailSupported
        if (authDivider) authDivider.hidden = !emailSupported
        applyCapabilities(Boolean(info.email?.code), Boolean(info.phone?.sms))
      })
      .catch(() => {
        syncEmailMode()
        syncPwdMode()
      })

    syncEmailMode()
    syncPwdMode()
  }
}

// Standalone sign-in / sign-up pages (/account/sign-in, /zh/account/sign-in)
const authStage = document.querySelector<HTMLElement>("[data-account-auth]")
if (authStage) {
  const zh = authStage.dataset.lang === "zh"
  const portalHref = authStage.dataset.portalHref ?? (zh ? "/zh/account/" : "/account/")
  captureNextParam()
  bindAuthWidget(authStage, zh, portalHref, (token) => {
    setToken(token)
    window.location.assign(portalHref)
  })
}

// Full Account Management Portal (/account, /zh/account)
const portalRoot = document.querySelector<HTMLElement>("[data-account-portal]")
if (portalRoot) {
  const lang = portalRoot.dataset.lang === "zh" ? "zh" : "en"
  const zh = lang === "zh"
  const portalHref = portalRoot.dataset.portalHref ?? (zh ? "/zh/account/" : "/account/")
  const editionName = isCnHost ? (zh ? "国内版" : "China") : zh ? "国际版" : "Global"

  let state = loadState()

  const authGate = portalRoot.querySelector<HTMLElement>("[data-portal-gate]")
  const workspace = portalRoot.querySelector<HTMLElement>("[data-portal-workspace]")
  const toastEl = portalRoot.querySelector<HTMLElement>("[data-portal-toast]")
  const authErr = portalRoot.querySelector<HTMLElement>("[data-auth-error]")

  let toastTimer: number | undefined
  const showToast = (msg: string) => {
    if (!toastEl) return
    toastEl.textContent = msg
    toastEl.hidden = false
    window.clearTimeout(toastTimer)
    toastTimer = window.setTimeout(() => {
      toastEl.hidden = true
    }, 2600)
  }

  for (const el of portalRoot.querySelectorAll<HTMLElement>("[data-edition-label]")) {
    el.textContent = editionName
  }
  for (const el of portalRoot.querySelectorAll<HTMLElement>("[data-api-endpoint]")) {
    el.textContent = API_ENDPOINT
  }
  for (const link of portalRoot.querySelectorAll<HTMLAnchorElement>("[data-console-link]")) {
    link.href = CONSOLE_URL
  }
  for (const link of portalRoot.querySelectorAll<HTMLAnchorElement>("[data-hub-link]")) {
    link.href = HUB_ORIGIN
  }
  for (const el of portalRoot.querySelectorAll<HTMLElement>("[data-login-cmd]")) {
    el.textContent = LOGIN_CMD
  }
  for (const el of portalRoot.querySelectorAll<HTMLElement>("[data-billing-note]")) {
    el.textContent = isCnHost
      ? zh
        ? "人民币（CNY）计费"
        : "Billed in CNY (¥)"
      : zh
        ? "美元（USD）计费"
        : "Billed in USD ($)"
  }

  const navButtons = portalRoot.querySelectorAll<HTMLButtonElement>("[data-portal-tab]")
  const panels = portalRoot.querySelectorAll<HTMLElement>("[data-portal-panel]")
  const validTabs = new Set(["overview", "hosts", "keys", "bills", "pricing", "security"])
  const hashTab = window.location.hash.replace(/^#/, "")
  let activeTab = validTabs.has(hashTab) ? hashTab : "overview"

  const getPricingWindow = () => {
    const bj = new Date(Date.now() + 8 * 3_600_000)
    const day = bj.getUTCDay()
    const hour = bj.getUTCHours()
    const isWeekday = day >= 1 && day <= 5
    const isPeak = isWeekday && ((hour >= 9 && hour < 12) || (hour >= 14 && hour < 18))
    const next =
      isWeekday && hour >= 9 && hour < 12
        ? zh ? "12:00 切谷时" : "Off-peak 12:00"
        : isWeekday && hour >= 14 && hour < 18
          ? zh ? "18:00 切谷时" : "Off-peak 18:00"
          : isWeekday && hour < 9
            ? zh ? "09:00 切峰时" : "Peak 09:00"
            : isWeekday && hour >= 12 && hour < 14
              ? zh ? "14:00 切峰时" : "Peak 14:00"
              : day === 5 || day === 6 || day === 0
                ? zh ? "周一 09:00 切峰时" : "Peak Mon 09:00"
                : zh ? "明日 09:00 切峰时" : "Peak tomorrow 09:00"
    return {
      isPeak,
      text: isPeak
        ? zh ? `峰时 · ${next}` : `Peak · ${next}`
        : zh ? `谷时半价 · ${next}` : `Off-Peak 50% · ${next}`,
      title: zh
        ? "工作日 09:00–12:00、14:00–18:00（北京时间）为峰时，其余时段及周末为谷时半价"
        : "Peak: Mon–Fri 09:00–12:00 & 14:00–18:00 UTC+8; Off-Peak (50%): all other hours & weekends",
    }
  }

  const updatePricingPills = () => {
    const win = getPricingWindow()
    for (const pill of portalRoot.querySelectorAll<HTMLElement>("[data-pricing-pill]")) {
      pill.hidden = !isCnHost
      pill.textContent = win.text
      pill.title = win.title
      pill.classList.toggle("is-peak", win.isPeak)
      pill.classList.toggle("is-offpeak", !win.isPeak)
    }
  }
  updatePricingPills()
  window.setInterval(updatePricingPills, 30_000)

  let billsLoaded = false
  const fmtBillTime = (ms: number) => {
    if (!ms) return "--"
    const d = new Date(ms)
    const pad = (n: number) => String(n).padStart(2, "0")
    return `${d.getMonth() + 1}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
  }

  const fmtBillMoney = (n: number, sym = "¥") => {
    const safe = Number.isFinite(n) && n > 0 ? n : 0
    if (safe > 0 && safe < 0.01) return `${sym}${safe.toFixed(4)}`
    return `${sym}${safe.toFixed(2)}`
  }

  type BillUsageItem = {
    startedAtMs: number
    model: string
    inputTokens: number
    outputTokens: number
    cachedInputTokens: number
    cost: number
    isPeak: boolean
    apiKeyName?: string
    platform?: string
    platformZh?: string
    platformEn?: string
  }

  type BillTopupRow = {
    ts: number
    title: string
    method: string
    status: string
    paid: boolean
    amount: string
  }

  const BILLS_PAGE_SIZE = 10
  let cachedUsageBills: BillUsageItem[] = []
  let cachedTopupRows: BillTopupRow[] = []
  let usagePage = 1
  let topupPage = 1

  function buildPageNumbers(current: number, totalPages: number): Array<number | "..."> {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, idx) => idx + 1)
    }
    const pages: Array<number | "..."> = [1]
    const start = Math.max(2, current - 1)
    const end = Math.min(totalPages - 1, current + 1)
    if (start > 2) pages.push("...")
    for (let p = start; p <= end; p++) pages.push(p)
    if (end < totalPages - 1) pages.push("...")
    pages.push(totalPages)
    return pages
  }

  function renderBillsPager(total: number, page: number, kind: "usage" | "topups"): string {
    const totalPages = Math.max(1, Math.ceil(total / BILLS_PAGE_SIZE))
    if (totalPages <= 1) return ""
    const nums = buildPageNumbers(page, totalPages)
    return `
      <div class="bills-pager" data-bills-pager="${kind}">
        <span class="bills-pager-meta">${
          zh
            ? `第 ${page} / ${totalPages} 页 · 共 ${total} 条`
            : `Page ${page} of ${totalPages} · ${total} records`
        }</span>
        <div class="bills-pager-btns">
          <button type="button" class="bills-page-btn" data-bills-kind="${kind}" data-bills-page="${page - 1}"${page <= 1 ? " disabled" : ""}>${zh ? "上一页" : "Prev"}</button>
          ${nums
            .map((entry) =>
              entry === "..."
                ? `<span class="bills-page-ellipsis">…</span>`
                : `<button type="button" class="bills-page-btn${entry === page ? " is-active" : ""}" data-bills-kind="${kind}" data-bills-page="${entry}"${entry === page ? ' aria-current="page"' : ""}>${entry}</button>`,
            )
            .join("")}
          <button type="button" class="bills-page-btn" data-bills-kind="${kind}" data-bills-page="${page + 1}"${page >= totalPages ? " disabled" : ""}>${zh ? "下一页" : "Next"}</button>
        </div>
      </div>`
  }

  function renderUsageBills(usageBox: HTMLElement) {
    if (cachedUsageBills.length === 0) {
      usageBox.innerHTML = `<p class="empty">${zh ? "暂无模型调用消费记录。" : "No API usage records yet."}</p>`
      return
    }
    const totalPages = Math.max(1, Math.ceil(cachedUsageBills.length / BILLS_PAGE_SIZE))
    usagePage = Math.min(Math.max(1, usagePage), totalPages)
    const slice = cachedUsageBills.slice((usagePage - 1) * BILLS_PAGE_SIZE, usagePage * BILLS_PAGE_SIZE)
    usageBox.innerHTML = `
      <div class="bills-table-scroll">
        <table class="bills-table">
          <thead>
            <tr>
              <th>${zh ? "时间" : "Time"}</th>
              <th>${zh ? "平台" : "Platform"}</th>
              <th>${zh ? "模型" : "Model"}</th>
              <th>${zh ? "时段" : "Window"}</th>
              <th class="num">${zh ? "输入 / 缓存 / 输出" : "In / Cache / Out"}</th>
              <th class="num">${zh ? "费用" : "Cost"}</th>
            </tr>
          </thead>
          <tbody>
            ${slice
              .map((u) => {
                const pCode = escapeHtml(u.platform || "other")
                const pLabel = escapeHtml(zh ? u.platformZh || "其他软件" : u.platformEn || "Other App")
                const pTitle = u.apiKeyName
                  ? escapeHtml(zh ? `密钥：${u.apiKeyName}` : `Key: ${u.apiKeyName}`)
                  : ""
                return `<tr>
                  <td>${escapeHtml(fmtBillTime(u.startedAtMs))}</td>
                  <td><span class="platform-badge p-${pCode}"${pTitle ? ` title="${pTitle}"` : ""}>${pLabel}</span></td>
                  <td><code>${escapeHtml(u.model || "--")}</code></td>
                  <td><span class="bill-badge ${u.isPeak ? "peak" : "offpeak"}">${u.isPeak ? (zh ? "峰" : "Peak") : zh ? "谷" : "Off"}</span></td>
                  <td class="num">${u.inputTokens.toLocaleString()} / ${u.cachedInputTokens.toLocaleString()} / ${u.outputTokens.toLocaleString()}</td>
                  <td class="num">-${escapeHtml(fmtBillMoney(u.cost))}</td>
                </tr>`
              })
              .join("")}
          </tbody>
        </table>
      </div>
      ${renderBillsPager(cachedUsageBills.length, usagePage, "usage")}`
  }

  function renderTopupBills(topupsBox: HTMLElement) {
    if (cachedTopupRows.length === 0) {
      topupsBox.innerHTML = `<p class="empty">${zh ? "暂无充值或兑换记录。" : "No top-up or voucher records yet."}</p>`
      return
    }
    const totalPages = Math.max(1, Math.ceil(cachedTopupRows.length / BILLS_PAGE_SIZE))
    topupPage = Math.min(Math.max(1, topupPage), totalPages)
    const slice = cachedTopupRows.slice((topupPage - 1) * BILLS_PAGE_SIZE, topupPage * BILLS_PAGE_SIZE)
    topupsBox.innerHTML = `
      <div class="bills-table-scroll">
        <table class="bills-table">
          <thead>
            <tr>
              <th>${zh ? "时间" : "Time"}</th>
              <th>${zh ? "项目" : "Item"}</th>
              <th>${zh ? "方式" : "Method"}</th>
              <th>${zh ? "状态" : "Status"}</th>
              <th class="num">${zh ? "金额" : "Amount"}</th>
            </tr>
          </thead>
          <tbody>
            ${slice
              .map(
                (item) => `<tr>
                  <td>${escapeHtml(fmtBillTime(item.ts))}</td>
                  <td>${escapeHtml(item.title)}</td>
                  <td>${escapeHtml(item.method)}</td>
                  <td><span class="bill-badge ${item.paid ? "paid" : "pending"}">${escapeHtml(item.status)}</span></td>
                  <td class="num">${escapeHtml(item.amount)}</td>
                </tr>`,
              )
              .join("")}
          </tbody>
        </table>
      </div>
      ${renderBillsPager(cachedTopupRows.length, topupPage, "topups")}`
  }

  portalRoot?.addEventListener("click", (event) => {
    const target = (event.target as HTMLElement | null)?.closest<HTMLButtonElement>("[data-bills-page]")
    if (!target || target.disabled) return
    const nextPage = Number(target.dataset.billsPage)
    const kind = target.dataset.billsKind
    if (!Number.isFinite(nextPage) || nextPage < 1) return
    if (kind === "usage") {
      const usageBox = portalRoot.querySelector<HTMLElement>("[data-bills-usage]")
      if (!usageBox) return
      usagePage = nextPage
      renderUsageBills(usageBox)
      return
    }
    if (kind === "topups") {
      const topupsBox = portalRoot.querySelector<HTMLElement>("[data-bills-topups]")
      if (!topupsBox) return
      topupPage = nextPage
      renderTopupBills(topupsBox)
    }
  })

  async function hydrateBills(force = false) {
    const usageBox = portalRoot?.querySelector<HTMLElement>("[data-bills-usage]")
    const topupsBox = portalRoot?.querySelector<HTMLElement>("[data-bills-topups]")
    if (!usageBox || !topupsBox) return
    if (!isCnHost || !state.live) {
      usageBox.innerHTML = `<p class="empty">${zh ? "登录后即可查看实时人民币消费明细。" : "Sign in to view live usage records."}</p>`
      topupsBox.innerHTML = `<p class="empty">${zh ? "暂无充值或兑换记录。" : "No top-up or voucher records yet."}</p>`
      return
    }
    if (billsLoaded && !force) return
    usageBox.innerHTML = `<p class="empty">${zh ? "正在加载消费明细…" : "Loading usage history…"}</p>`
    topupsBox.innerHTML = `<p class="empty">${zh ? "正在加载充值记录…" : "Loading recharge history…"}</p>`
    try {
      const res = await fetch("/portal/api/bills", { credentials: "include" })
      if (!res.ok) throw new Error(`http_${res.status}`)
      const data = (await res.json()) as {
        usage?: BillUsageItem[]
        topups?: Array<{
          id: string
          name: string
          quota: number
          status: string
          method: string
          createdAtMs: number
          paidAtMs?: number | null
        }>
        redeems?: Array<{
          id: string
          action: string
          createdAtMs: number
          detail?: Record<string, unknown>
        }>
      }
      billsLoaded = true
      cachedUsageBills = data.usage ?? []
      usagePage = 1
      renderUsageBills(usageBox)

      const topups = data.topups ?? []
      const redeems = data.redeems ?? []
      cachedTopupRows = [
        ...topups.map((t) => ({
          ts: t.paidAtMs || t.createdAtMs,
          title: t.name || (zh ? "余额充值" : "Top-up"),
          method: t.method === "alipay" ? (zh ? "支付宝" : "Alipay") : t.method || "--",
          status: t.status === "paid" ? (zh ? "已到账" : "Paid") : zh ? "待支付" : t.status || "Pending",
          paid: t.status === "paid",
          amount: `+${fmtBillMoney(t.quota)}`,
        })),
        ...redeems.map((r) => ({
          ts: r.createdAtMs,
          title: zh ? "兑换码入账" : "Voucher redeemed",
          method: zh ? "兑换码" : "Voucher",
          status: zh ? "已到账" : "Applied",
          paid: true,
          amount: zh ? "已入账" : "Credited",
        })),
      ].sort((a, b) => b.ts - a.ts)
      topupPage = 1
      renderTopupBills(topupsBox)
    } catch {
      usageBox.innerHTML = `<p class="empty">${zh ? "账单明细加载失败，请点击右上角刷新重试。" : "Failed to load billing details. Please refresh."}</p>`
      topupsBox.innerHTML = `<p class="empty">${zh ? "充值记录暂不可用。" : "Recharge history unavailable."}</p>`
    }
  }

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
    if (tab === "bills") void hydrateBills(false)
  }

  portalRoot.querySelector<HTMLButtonElement>("[data-refresh-bills]")?.addEventListener("click", () => {
    void hydrateBills(true)
  })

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
    const providerLabel =
      state.profile.provider === "email"
        ? zh
          ? "邮箱"
          : "Email"
        : state.profile.provider === "phone"
          ? zh
            ? "手机号"
            : "Phone"
          : state.live
            ? "GitHub"
            : zh
              ? "预览模式"
              : "Preview"
    setText("[data-profile-name]", state.profile.name || (zh ? "miao 用户" : "miao User"))
    setText("[data-profile-handle]", state.profile.handle ? `@${state.profile.handle}` : "")
    setText("[data-profile-email]", state.profile.email)
    setText("[data-auth-mode-badge]", providerLabel)
    setText("[data-security-provider]", providerLabel)
    setText("[data-kpi-hosts]", zh ? `${onlineCount} 台在线` : `${onlineCount} online`)
    setText("[data-kpi-keys]", zh ? `${state.keys.length} 个` : `${state.keys.length}`)

    // Real billing display — never show fake quota caps when signed into a live account
    const sym = state.billing.currency === "CNY" || isCnHost ? "¥" : "$"
    const kpiQuota = portalRoot.querySelector<HTMLElement>("[data-quota-kpi]")
    const detailQuota = portalRoot.querySelector<HTMLElement>("[data-quota-detail]")
    const meterWrap = portalRoot.querySelector<HTMLElement>("[data-quota-meter]")
    const fillQuota = portalRoot.querySelector<HTMLElement>("[data-quota-fill]")
    const walletUserTag = portalRoot.querySelector<HTMLElement>("[data-wallet-user]")
    const redeemForm = portalRoot.querySelector<HTMLFormElement>("[data-redeem-form]")
    const modelsStrip = portalRoot.querySelector<HTMLElement>("[data-models-strip]")

    if (walletUserTag) {
      walletUserTag.hidden = !(state.live && state.billing.connected && state.billing.userName)
      walletUserTag.textContent = state.billing.userName
    }
    if (redeemForm) redeemForm.hidden = !(state.live && isCnHost && state.billing.connected)
    if (modelsStrip) {
      if (state.live && state.billing.connected && state.billing.models.length > 0) {
        modelsStrip.hidden = false
        modelsStrip.innerHTML = `<span class="meta-k">${zh ? "可用模型：" : "Models:"}</span>${state.billing.models
          .map((m) => `<span class="model-pill">${escapeHtml(m)}</span>`)
          .join("")}`
      } else {
        modelsStrip.hidden = true
      }
    }
    const membershipCard = portalRoot.querySelector<HTMLElement>("[data-membership-card]")
    const activeMembership = state.billing.membership ?? null
    if (membershipCard) {
      if (state.live && isCnHost && state.billing.connected && activeMembership) {
        membershipCard.hidden = false
        const mBadge = membershipCard.querySelector<HTMLElement>("[data-membership-badge]")
        const mCta = membershipCard.querySelector<HTMLAnchorElement>("[data-membership-cta]")
        const mSummary = membershipCard.querySelector<HTMLElement>("[data-membership-summary]")
        const mExpiry = membershipCard.querySelector<HTMLElement>("[data-membership-expiry]")
        const mHosts = membershipCard.querySelector<HTMLElement>("[data-membership-hosts]")
        const mPool = membershipCard.querySelector<HTMLElement>("[data-membership-pool]")
        const mDiscount = membershipCard.querySelector<HTMLElement>("[data-membership-discount]")

        if (mBadge) mBadge.textContent = zh ? activeMembership.nameZh : activeMembership.nameEn
        if (mCta) {
          mCta.hidden = activeMembership.isAdmin
          mCta.textContent = activeMembership.plan === "cloud"
            ? zh ? "续费 Miao Cloud" : "Renew Miao Cloud"
            : zh ? "升级 Miao Cloud" : "Upgrade to Cloud"
        }
        if (mSummary) {
          if (activeMembership.isAdmin) {
            mSummary.textContent = zh
              ? "管理员账户：远程主机数量、跨端云同步及模型调用均不受限制。"
              : "Admin account: unlimited hosts, cloud sync, and unrestricted model usage."
          } else if (activeMembership.plan === "cloud") {
            mSummary.textContent = zh
              ? "Miao Cloud 云服务生效中：支持最多 5 台远程主机连接、全端加密云同步、每月 ¥20 标准价赠送额度及 6.0 折算力计费（到期不自动续费）。"
              : "Miao Cloud active: up to 5 remote hosts, encrypted sync, ¥20/mo compute credit, and 40% off balance usage."
          } else if (activeMembership.plan === "cloud_trial") {
            mSummary.textContent = zh
              ? "当前处于 14 天 Miao Cloud 试用期；试用结束后将自动切换为免费版，本地数据与充值余额均完整保留。"
              : "14-day Miao Cloud trial active. Switches automatically to Free when trial ends, keeping all local data and balance."
          } else {
            mSummary.textContent = zh
              ? "本地客户端与自带 API Key 永久免费；升级 Miao Cloud（¥19/月 · ¥49/季 · ¥179/年）可解锁多机远程、跨端云同步、每月 ¥20 赠送额度及 6.0 折算力费率。"
              : "Local apps & BYOK remain free forever. Upgrade to Miao Cloud for multi-host relay, encrypted sync, ¥20/mo credit & 40% off usage."
          }
        }
        if (mExpiry) {
          if (activeMembership.isAdmin) {
            mExpiry.textContent = zh ? "无限制" : "Unlimited"
          } else if (activeMembership.expiresAtMs) {
            const d = new Date(activeMembership.expiresAtMs)
            const ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
            mExpiry.textContent = activeMembership.daysRemaining !== null
              ? zh ? `${ds}（剩余 ${activeMembership.daysRemaining} 天）` : `${ds} (${activeMembership.daysRemaining}d)`
              : ds
          } else {
            mExpiry.textContent = zh ? "免费版" : "Free"
          }
        }
        if (mHosts) {
          mHosts.textContent = activeMembership.hostsLimit === null
            ? zh ? "无限制" : "Unlimited"
            : zh ? `最多 ${activeMembership.hostsLimit} 台` : `Up to ${activeMembership.hostsLimit}`
        }
        if (mPool) {
          if (activeMembership.isAdmin) {
            mPool.textContent = zh ? "无限制" : "Unlimited"
          } else if (activeMembership.monthlyPoolCny > 0) {
            mPool.textContent = `¥${activeMembership.monthlyPoolRemainingCny.toFixed(2)} / ¥${activeMembership.monthlyPoolCny.toFixed(0)}`
          } else {
            mPool.textContent = zh ? "未包含" : "Not included"
          }
        }
        if (mDiscount) {
          mDiscount.textContent = activeMembership.isAdmin
            ? zh ? "管理员权限" : "Admin"
            : zh ? `${activeMembership.topupDiscount.toFixed(1)} 折` : `${Math.round((10 - activeMembership.topupDiscount) * 10)}% off`
        }
      } else {
        membershipCard.hidden = true
      }
    }

    const tierStrip = portalRoot.querySelector<HTMLElement>("[data-tier-strip]")
    if (tierStrip) {
      if (state.live && isCnHost && state.billing.connected && activeMembership) {
        tierStrip.hidden = false
        const badgeEl = tierStrip.querySelector<HTMLElement>("[data-tier-badge]")
        const earlyEl = tierStrip.querySelector<HTMLElement>("[data-tier-early-pill]")
        const paidEl = tierStrip.querySelector<HTMLElement>("[data-tier-paid]")
        const fillEl = tierStrip.querySelector<HTMLElement>("[data-tier-fill]")
        const descEl = tierStrip.querySelector<HTMLElement>("[data-tier-desc]")
        if (badgeEl) {
          const discLabel = activeMembership.isAdmin
            ? zh ? "无限制" : "Unlimited"
            : zh ? `算力 ${activeMembership.topupDiscount.toFixed(1)} 折` : `${Math.round((10 - activeMembership.topupDiscount) * 10)}% off`
          badgeEl.textContent = `${zh ? activeMembership.nameZh : activeMembership.nameEn} · ${discLabel}`
        }
        if (earlyEl) {
          earlyEl.hidden = !activeMembership.isCloudActive || activeMembership.isAdmin
          earlyEl.textContent = activeMembership.plan === "cloud_trial"
            ? zh ? "14 天试用期" : "14-Day Trial"
            : zh ? "Miao Cloud 生效中" : "Miao Cloud Active"
        }
        if (paidEl) {
          if (activeMembership.isAdmin) {
            paidEl.textContent = zh ? "管理员无限制权限" : "Admin unlimited access"
          } else if (activeMembership.monthlyPoolCny > 0) {
            paidEl.textContent = zh
              ? `本月赠送额度剩余 ¥${activeMembership.monthlyPoolRemainingCny.toFixed(2)} / ¥${activeMembership.monthlyPoolCny.toFixed(0)}（标准价）`
              : `Monthly credit left ¥${activeMembership.monthlyPoolRemainingCny.toFixed(2)} / ¥${activeMembership.monthlyPoolCny.toFixed(0)}`
          } else {
            paidEl.textContent = zh ? "当前按标准价 8.5 折计费" : "Billed at 15% off"
          }
        }
        if (fillEl) {
          const pct = activeMembership.isAdmin
            ? 100
            : activeMembership.monthlyPoolCny > 0
              ? Math.min(100, Math.round((activeMembership.monthlyPoolRemainingCny / activeMembership.monthlyPoolCny) * 100))
              : 0
          fillEl.style.width = `${pct}%`
        }
        if (descEl) {
          if (activeMembership.isAdmin) {
            descEl.textContent = zh
              ? "管理员账户：远程主机数量、算力调用额度及内置模型权限均不受限制。"
              : "Admin account: unlimited hosts, unrestricted quota, and all models enabled."
          } else if (activeMembership.isCloudActive) {
            descEl.textContent = zh
              ? "调用时优先抵扣每月赠送额度（官方客户端空闲时段按 0.5× 计费），超出后自动按 6.0 折扣除长期有效余额。"
              : "Monthly credit is consumed first (0.5× off-peak in official apps), then balance continues at 40% off."
          } else {
            descEl.textContent = zh
              ? "当前为免费版，算力余额按官方标准价 8.5 折计费；升级 Miao Cloud（¥19/月起）可享 6.0 折费率及每月 ¥20 赠送额度。"
              : "Free balance usage is 15% off. Upgrade to Miao Cloud (from ¥19/mo) for 40% off and ¥20/mo compute credit."
          }
        }
      } else {
        tierStrip.hidden = true
      }
    }
    for (const row of portalRoot.querySelectorAll<HTMLElement>("[data-plan-row]")) {
      const target = row.dataset.planRow
      const isMatch = Boolean(
        activeMembership &&
          ((target === "cloud" && activeMembership.isCloudActive) || (target === "free" && !activeMembership.isCloudActive)),
      )
      row.classList.toggle("is-current-tier", isMatch)
    }

    const referralCard = portalRoot.querySelector<HTMLElement>("[data-referral-card]")
    const activeRef = state.billing.referral ?? null
    if (referralCard) {
      if (state.live && isCnHost && state.billing.connected && activeRef) {
        referralCard.hidden = false
        const linkEl = referralCard.querySelector<HTMLElement>("[data-referral-link]")
        const codeEl = referralCard.querySelector<HTMLElement>("[data-referral-code]")
        const invitedEl = referralCard.querySelector<HTMLElement>("[data-ref-invited]")
        const qualifiedEl = referralCard.querySelector<HTMLElement>("[data-ref-qualified]")
        const progressEl = referralCard.querySelector<HTMLElement>("[data-ref-progress]")
        const earnedEl = referralCard.querySelector<HTMLElement>("[data-ref-earned]")
        const boundPill = referralCard.querySelector<HTMLElement>("[data-referral-bound-pill]")
        const bindForm = referralCard.querySelector<HTMLFormElement>("[data-referral-bind-form]")

        const shareUrl = zh ? activeRef.inviteUrl : activeRef.inviteUrlEn || activeRef.inviteUrl
        if (linkEl) linkEl.textContent = shareUrl
        if (codeEl) codeEl.textContent = activeRef.code
        if (invitedEl) invitedEl.textContent = String(activeRef.stats.invitedCount)
        if (qualifiedEl) qualifiedEl.textContent = String(activeRef.stats.qualifiedCount)
        if (progressEl) progressEl.textContent = `+¥${activeRef.stats.progressBoostCny.toFixed(2)}`
        if (earnedEl) earnedEl.textContent = `¥${activeRef.stats.totalEarnedCny.toFixed(2)}`

        if (boundPill) {
          if (activeRef.boundCode) {
            boundPill.hidden = false
            boundPill.textContent = activeRef.firstBonusDone
              ? zh
                ? `已通过 ${activeRef.boundCode} 享首充奖励`
                : `First bonus claimed via ${activeRef.boundCode}`
              : zh
                ? `已绑定 ${activeRef.boundCode} · 首充 ≥¥10 享 +8%`
                : `Bound to ${activeRef.boundCode} · +8% on first ¥10+ top-up`
          } else {
            boundPill.hidden = true
          }
        }
        if (bindForm) {
          bindForm.hidden = !activeRef.canBind
          if (activeRef.canBind) {
            const pending = readStoredRefCode()
            const input = bindForm.querySelector<HTMLInputElement>('input[name="inviteCode"]')
            if (pending && input && !input.value && pending !== activeRef.code) {
              input.value = pending
            }
          }
        }
      } else {
        referralCard.hidden = true
      }
    }

    if (!state.live) {
      // Demo preview mode only
      const used = isCnHost ? 48 : 6.8
      if (kpiQuota) kpiQuota.innerHTML = `${sym}${used.toFixed(2)}`
      if (detailQuota) detailQuota.innerHTML = `${sym}${used.toFixed(2)}`
      if (meterWrap) meterWrap.hidden = true
      setText("[data-quota-pct]", zh ? "示例 · 按量计费" : "Preview · Pay as you go")
      setText("[data-quota-tag]", zh ? "示例" : "Preview")
    } else if (state.billing.connected) {
      const usedVal = state.billing.used ?? 0
      const limitVal = state.billing.limit
      const fmtMoney = (n: number) => (n > 0 && n < 0.01 ? n.toFixed(4) : n.toFixed(2))
      if (limitVal !== null && limitVal >= 0) {
        const remaining = Math.max(0, limitVal - usedVal)
        const pct = limitVal > 0 ? Math.min(100, Math.round((usedVal / limitVal) * 100)) : 0
        setText("[data-quota-label]", zh ? "可用余额" : "Available Balance")
        if (kpiQuota) kpiQuota.innerHTML = `${sym}${fmtMoney(remaining)} <span>/ ${sym}${fmtMoney(limitVal)}</span>`
        if (detailQuota) {
          detailQuota.innerHTML = zh
            ? `可用 ${sym}${fmtMoney(remaining)} <span>（已用 ${sym}${fmtMoney(usedVal)} / 总额度 ${sym}${fmtMoney(limitVal)}）</span>`
            : `${sym}${fmtMoney(remaining)} available <span>(${sym}${fmtMoney(usedVal)} / ${sym}${fmtMoney(limitVal)} used)</span>`
        }
        if (meterWrap) meterWrap.hidden = false
        if (fillQuota) fillQuota.style.width = `${pct}%`
        setText(
          "[data-quota-pct]",
          limitVal <= 0
            ? zh
              ? "余额不足，请先充值"
              : "Top up to start"
            : zh
              ? `已用 ${sym}${fmtMoney(usedVal)}（${pct}%）`
              : `${sym}${fmtMoney(usedVal)} used (${pct}%)`,
        )
        setText("[data-quota-tag]", zh ? `已用 ${pct}%` : `${pct}% used`)
      } else {
        setText("[data-quota-label]", zh ? "本月用量" : "Monthly Usage")
        if (kpiQuota) kpiQuota.innerHTML = `${sym}${usedVal.toFixed(2)}`
        if (detailQuota) detailQuota.innerHTML = `${sym}${usedVal.toFixed(2)}`
        if (meterWrap) meterWrap.hidden = true
        setText("[data-quota-pct]", zh ? "无上限 · 按量计费" : "No cap · Pay as you go")
        setText("[data-quota-tag]", zh ? "按量计费" : "Pay as you go")
      }
    } else {
      if (kpiQuota) kpiQuota.textContent = `${sym}0.00`
      if (detailQuota) detailQuota.textContent = `${sym}0.00`
      if (meterWrap) meterWrap.hidden = true
      setText("[data-quota-pct]", zh ? "按实际用量计费" : "Pay as you go")
      setText("[data-quota-tag]", isCnHost ? (zh ? "人民币计费" : "CNY") : "USD")
    }

    const hostsList = portalRoot.querySelector<HTMLElement>("[data-hosts-list]")
    if (hostsList) {
      if (state.hosts.length === 0) {
        hostsList.innerHTML = `<p class="empty">${zh ? "还没有绑定电脑。在电脑上登录同一个 GitHub 账号后会自动显示。" : "No computers linked yet."}</p>`
      } else {
        hostsList.innerHTML = state.hosts
          .map(
            (h) => `
            <div class="row-item">
              <div class="row-main">
                <div class="row-title">
                  <span class="status-dot ${h.online ? "is-online" : ""}" aria-hidden="true"></span>
                  <strong>${escapeHtml(h.name)}</strong>
                  <span class="tag ${h.online ? "online" : ""}">${h.online ? (zh ? "在线" : "Online") : zh ? "离线" : "Offline"}</span>
                </div>
                <p class="row-sub">${escapeHtml(zh ? h.descZh : h.descEn)} · ${escapeHtml(zh ? h.lastSeenZh : h.lastSeenEn)}</p>
              </div>
              <div class="row-actions">
                ${
                  h.online
                    ? `<a class="btn-ghost compact" href="${HUB_ORIGIN}" target="_blank" rel="noopener">${zh ? "查看 ↗" : "Open ↗"}</a>`
                    : `<button type="button" class="btn-ghost compact danger" data-revoke-host="${escapeHtml(h.id)}">${zh ? "删除" : "Remove"}</button>`
                }
              </div>
            </div>`,
          )
          .join("")
      }
    }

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
                <div class="row-title"><strong>${escapeHtml(k.name)}</strong></div>
                <p class="row-sub"><code>${escapeHtml(k.prefix)}</code> · ${escapeHtml(k.created)} · ${escapeHtml(zh ? k.lastUsedZh : k.lastUsedEn)}</p>
              </div>
              <div class="row-actions">
                <button type="button" class="btn-ghost compact danger" data-revoke-key="${escapeHtml(k.id)}">${zh ? "删除" : "Delete"}</button>
              </div>
            </div>`,
          )
          .join("")
      }
    }

    const sessionsList = portalRoot.querySelector<HTMLElement>("[data-sessions-list]")
    if (sessionsList) {
      sessionsList.innerHTML = state.sessions
        .map(
          (s) => `
          <div class="row-item">
            <div class="row-main">
              <div class="row-title">
                <strong>${escapeHtml(zh ? s.deviceZh : s.deviceEn)}</strong>
                ${s.current ? `<span class="tag active">${zh ? "当前" : "Current"}</span>` : ""}
              </div>
              <p class="row-sub">${escapeHtml(zh ? s.locationZh : s.locationEn)} · ${escapeHtml(zh ? s.activeZh : s.activeEn)}</p>
            </div>
            <div class="row-actions">
              ${
                s.current
                  ? ""
                  : `<button type="button" class="btn-ghost compact danger" data-revoke-session="${escapeHtml(s.id)}">${zh ? "退出" : "Log out"}</button>`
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

    const keyRevealNode = portalRoot.querySelector<HTMLElement>("[data-new-key-banner]")
    const keyRevealCodeNode = portalRoot.querySelector<HTMLElement>("[data-new-key-value]")
    if (keyRevealNode) {
      keyRevealNode.hidden = !(keyRevealCodeNode?.textContent?.trim())
    }

    setTab(activeTab)
  }

  function readStoredRefCode(): string {
    try {
      const fromUrl = new URLSearchParams(window.location.search).get("ref")
      if (fromUrl) {
        const clean = fromUrl.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 16)
        if (clean.length >= 4) {
          localStorage.setItem("miao_ref_code", clean)
          return clean
        }
      }
      return (localStorage.getItem("miao_ref_code") || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 16)
    } catch {
      return ""
    }
  }

  function clearStoredRefCode() {
    try {
      localStorage.removeItem("miao_ref_code")
    } catch {}
  }

  async function hydrateMtokWallet() {
    state.billing = {
      connected: false,
      userName: "",
      currency: isCnHost ? "CNY" : "USD",
      used: null,
      limit: null,
      pct: null,
      models: [],
      referral: null,
    }
    state.keys = []
    if (!isCnHost) return
    try {
      let ssoTier: TierInfo | null = null
      let ssoMembership: MembershipInfo | null = null
      let referralInfo: ReferralInfo | null = null
      const pendingRef = readStoredRefCode()
      const token = getToken()
      if (!token) return
      // Always sync the mtok wallet cookie with the active Hub bearer token so
      // a stale cookie from a previous account can never hijack this session.
      const ssoRes = await fetch("/portal/api/sso", {
        method: "POST",
        credentials: "include",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(pendingRef ? { refCode: pendingRef } : {}),
      })
      if (!ssoRes.ok) return
      const ssoJson = (await ssoRes.json().catch(() => ({}))) as {
        tier?: TierInfo
        membership?: MembershipInfo
        referral?: ReferralInfo
      }
      if (ssoJson.tier) ssoTier = ssoJson.tier
      if (ssoJson.membership) ssoMembership = ssoJson.membership
      if (ssoJson.referral) referralInfo = ssoJson.referral
      const ctxRes = await fetch("/portal/api/context", { credentials: "include" })
      if (!ctxRes.ok) return
      const ctx = (await ctxRes.json()) as { user?: { name?: string } }
      const [usageRes, quotaRes, keysRes, modelsRes, billsRes, refRes] = await Promise.all([
        fetch("/portal/api/usage", { credentials: "include" }),
        fetch("/portal/api/quota", { credentials: "include" }),
        fetch("/portal/api/keys", { credentials: "include" }),
        fetch("/portal/api/models", { credentials: "include" }),
        fetch("/portal/api/bills", { credentials: "include" }),
        fetch("/portal/api/referral", { credentials: "include" }),
      ])
      if (billsRes.ok) {
        const billsJson = (await billsRes.json().catch(() => ({}))) as { tier?: TierInfo; membership?: MembershipInfo }
        if (billsJson.tier) ssoTier = billsJson.tier
        if (billsJson.membership) ssoMembership = billsJson.membership
      }
      if (refRes.ok) {
        const refJson = (await refRes.json().catch(() => ({}))) as ReferralInfo & { ok?: boolean }
        if (refJson.ok && refJson.code) {
          referralInfo = refJson
          if (pendingRef && refJson.canBind && pendingRef !== refJson.code) {
            const bindRes = await fetch("/portal/api/referral/bind", {
              method: "POST",
              credentials: "include",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ code: pendingRef }),
            })
            const bindJson = (await bindRes.json().catch(() => ({}))) as {
              ok?: boolean
              referral?: ReferralInfo
              tier?: TierInfo
            }
            if (bindJson.referral) referralInfo = bindJson.referral
            if (bindJson.tier) ssoTier = bindJson.tier
            clearStoredRefCode()
          } else if (refJson.boundCode || !refJson.canBind) {
            clearStoredRefCode()
          }
        }
      }
      let costNum = 0
      let currency: "CNY" | "USD" = "CNY"
      if (usageRes.ok) {
        const u = (await usageRes.json()) as { summary?: { cost?: string; currency?: string | null } }
        const parsed = Number(u.summary?.cost ?? 0)
        if (Number.isFinite(parsed)) costNum = parsed
        if (u.summary?.currency === "USD") currency = "USD"
      }
      let limitNum: number | null = null
      if (quotaRes.ok) {
        const windows = (await quotaRes.json()) as Array<{
          windowKey?: string
          limit?: string
          used?: string
          unit?: string
        }>
        const ordered = [...windows].sort((a, b) =>
          a.windowKey === "primary" ? -1 : b.windowKey === "primary" ? 1 : 0,
        )
        const first = ordered.find((w) => w.limit !== undefined && w.limit !== null && w.limit !== "" && Number(w.limit) >= 0)
        if (first) {
          limitNum = Number(first.limit)
          if (first.used !== undefined && first.used !== null && first.used !== "") {
            const qUsed = Number(first.used)
            if (Number.isFinite(qUsed)) costNum = qUsed
          }
          if (first.unit === "USD" || first.unit === "CNY") currency = first.unit
        }
      }
      let modelNames: string[] = []
      if (modelsRes.ok) {
        const ms = (await modelsRes.json()) as Array<{ name: string; permitted?: boolean }>
        modelNames = ms.filter((m) => m.permitted !== false && m.name !== "mock-model").map((m) => m.name)
      }
      state.billing = {
        connected: true,
        userName: ctx.user?.name ?? "",
        currency,
        used: costNum,
        limit: limitNum,
        pct: limitNum && limitNum > 0 ? Math.min(100, Math.round((costNum / limitNum) * 100)) : null,
        models: modelNames,
        tier: ssoTier,
        membership: ssoMembership,
        referral: referralInfo,
      }
      if (keysRes.ok) {
        const ks = (await keysRes.json()) as Array<{ id: string; name: string; prefix: string }>
        state.keys = ks.map((k) => ({
          id: k.id,
          name: k.name,
          prefix: k.prefix,
          created: "",
          lastUsedZh: "有效",
          lastUsedEn: "Active",
          live: true,
        }))
      }
    } catch {
      // Wallet not logged in yet.
    }
  }

  async function hydrateLiveHub() {
    if (!getToken()) return
    try {
      const [acct, hostsResp, sessResp] = await Promise.all([
        hubFetch<{
          account?: { id?: string; status?: string; plan?: string; createdAt?: number }
          id?: string
          name?: string
          email?: string
          identities?: Array<{
            id?: string
            accountId?: string
            provider?: string
            subject?: string
            login?: string
            email?: string
            emailVerified?: boolean
            createdAt?: number
          }>
        }>("/api/hub/account"),
        hubFetch<{ data?: Array<{ hostID: string; name: string; online: boolean; createdAt: number }> }>("/api/hub/hosts"),
        hubFetch<{ data?: Array<{ id: string; client?: string; current?: boolean; lastUsedAt?: number; createdAt?: number }> }>("/api/hub/account/sessions"),
      ])
      const accountId = acct.account?.id || acct.id || ""
      const identities = Array.isArray(acct.identities) ? acct.identities : []
      const gh = identities.find((i) => i.provider === "github")
      const ph = identities.find((i) => i.provider === "phone")
      const em = identities.find((i) => i.provider === "email")
      const primaryIdentity = identities[0]
      const primaryProvider =
        em && !gh && !ph
          ? "email"
          : ph && !gh
            ? "phone"
            : gh
              ? "github"
              : primaryIdentity?.provider ?? "github"
      const rawPhone = ph?.email || ph?.subject || ""
      const maskedPhone = rawPhone ? maskPhone(rawPhone) : ""
      const emailLocal = em?.email?.includes("@") ? em.email.split("@")[0] : ""
      const rawGhLocal = gh?.email?.includes("@") ? gh.email.split("@")[0].replace(/^\d+\+/, "") : ""
      const ghLabel = gh?.login || (rawGhLocal && rawGhLocal !== gh?.subject ? rawGhLocal : "")
      const fallbackEmail = primaryIdentity?.email || acct.email || ""
      const fallbackLocal =
        fallbackEmail.includes("@") && !/^\d+@users\.noreply\.github\.com$/i.test(fallbackEmail)
          ? fallbackEmail.split("@")[0]
          : ""
      state.signedIn = true
      state.live = true
      state.profile = {
        name:
          acct.name ||
          ghLabel ||
          emailLocal ||
          (maskedPhone ? maskedPhone : fallbackLocal || (zh ? "miao 用户" : "miao User")),
        handle:
          ghLabel ||
          (primaryProvider === "phone" || primaryProvider === "email"
            ? ""
            : accountId.slice(0, 10) || gh?.subject?.slice(0, 10) || ""),
        email: em?.email || gh?.email || maskedPhone || fallbackEmail,
        provider: primaryProvider,
      }
      state.hosts = (hostsResp.data ?? []).map((h) => ({
        id: h.hostID,
        name: h.name,
        descZh: h.online ? "远程电脑" : "已绑定电脑",
        descEn: h.online ? "Remote computer" : "Linked computer",
        online: h.online,
        lastSeenZh: h.online ? "正在运行" : formatRelativeTime(h.createdAt, true),
        lastSeenEn: h.online ? "Running now" : formatRelativeTime(h.createdAt, false),
        live: true,
      }))
      state.sessions = (sessResp.data ?? []).map((s) => ({
        id: s.id,
        deviceZh: s.client === "web" ? "网页浏览器" : s.client || "客户端设备",
        deviceEn: s.client === "web" ? "Web browser" : s.client || "Client device",
        locationZh:
          primaryProvider === "email" ? "邮箱登录" : primaryProvider === "phone" ? "手机号登录" : "GitHub 登录",
        locationEn:
          primaryProvider === "email" ? "Email sign-in" : primaryProvider === "phone" ? "Phone sign-in" : "GitHub OAuth",
        current: Boolean(s.current),
        activeZh: formatRelativeTime(s.lastUsedAt ?? s.createdAt ?? Date.now(), true),
        activeEn: formatRelativeTime(s.lastUsedAt ?? s.createdAt ?? Date.now(), false),
        live: true,
      }))
      await hydrateMtokWallet()
      saveState(state)
      renderAll()
      const nextUrl = consumeNextUrl()
      if (nextUrl && nextUrl !== window.location.pathname) {
        window.location.assign(nextUrl)
      }
    } catch (err) {
      if (isHubAuthRejection(err)) {
        setToken(null)
        state.signedIn = false
        state.live = false
        saveState(state)
      }
      renderAll()
    }
  }

  // Capture any ?next= return path before cleaning query params
  captureNextParam()

  // Handle OAuth callback (?code=... or ?error=...)
  const params = new URLSearchParams(window.location.search)
  const oauthCode = params.get("code")
  const oauthError = params.get("error")
  if (oauthCode) {
    params.delete("code")
    params.delete("state")
    const clean = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ""}${window.location.hash}`
    window.history.replaceState(null, "", clean)
    const ghBtn = portalRoot.querySelector<HTMLButtonElement>("[data-github-signin]")
    const ghLabel = ghBtn?.querySelector<HTMLElement>("[data-github-label]")
    const origGhLabel = ghLabel?.textContent ?? ""
    if (ghBtn) ghBtn.disabled = true
    if (ghLabel) ghLabel.textContent = zh ? "正在完成 GitHub 登录…" : "Completing GitHub sign-in…"
    void hubFetch<{ token?: string }>("/api/auth/exchange", {
      method: "POST",
      body: JSON.stringify({ code: oauthCode, client: "web" }),
    })
      .then((res) => {
        if (!res.token) throw new Error("missing_token")
        setToken(res.token)
        return hydrateLiveHub()
      })
      .catch(() => {
        if (ghBtn) ghBtn.disabled = false
        if (ghLabel) ghLabel.textContent = origGhLabel
        if (authErr) {
          authErr.textContent = zh ? "GitHub 登录回调失效，请重试。" : "GitHub sign-in expired. Please try again."
          authErr.hidden = false
        }
      })
  } else if (oauthError) {
    params.delete("error")
    params.delete("state")
    const clean = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ""}${window.location.hash}`
    window.history.replaceState(null, "", clean)
    const msg = authErrorText(oauthError, zh)
    if (getToken()) {
      showToast(msg)
      void hydrateLiveHub()
    } else {
      if (state.signedIn) {
        state.signedIn = false
        state.live = false
        saveState(state)
      }
      if (authErr) {
        authErr.textContent = msg
        authErr.hidden = false
      }
    }
  } else if (getToken()) {
    void hydrateLiveHub()
  } else if (state.signedIn) {
    // No active session token in sessionStorage (or stale preview state);
    // always show the sign-in gate.
    state.signedIn = false
    state.live = false
    saveState(state)
  }

  bindAuthWidget(portalRoot, zh, portalHref, (token) => {
    setToken(token)
    void hydrateLiveHub()
  })

  const setPwdForm = portalRoot.querySelector<HTMLFormElement>("[data-set-password-form]")
  setPwdForm?.addEventListener("submit", (event) => {
    event.preventDefault()
    if (!state.live || !getToken()) {
      showToast(zh ? "预览模式下无法修改密码，请先登录真实账号。" : "Sign in to a live account to set a password.")
      return
    }
    const fd = new FormData(setPwdForm)
    const phone = String(fd.get("phone") ?? "").trim()
    const password = String(fd.get("password") ?? "")
    void hubFetch("/api/auth/phone/set-password", {
      method: "POST",
      body: JSON.stringify({ phone: phone || undefined, password }),
    })
      .then(() => {
        setPwdForm.reset()
        showToast(zh ? "手机登录密码已保存" : "Phone password saved")
      })
      .catch((err) => {
        showToast(authErrorText(err instanceof Error ? err.message : "", zh))
      })
  })

  for (const btn of portalRoot.querySelectorAll<HTMLButtonElement>("[data-sign-out]")) {
    btn.addEventListener("click", () => {
      if (state.live && getToken()) {
        void hubFetch("/api/auth/sign-out", { method: "POST" }).catch(() => {})
      }
      if (isCnHost) {
        void fetch("/portal/api/logout", { method: "POST", credentials: "include" }).catch(() => {})
      }
      setToken(null)
      state.signedIn = false
      state.live = false
      saveState(state)
      renderAll()
      showToast(zh ? "已退出登录" : "Logged out")
    })
  }

  const referralBindForm = portalRoot.querySelector<HTMLFormElement>("[data-referral-bind-form]")
  let referralBindInFlight = false
  referralBindForm?.addEventListener("submit", (event) => {
    event.preventDefault()
    if (referralBindInFlight) return
    const code = String(new FormData(referralBindForm).get("inviteCode") ?? "").trim()
    if (!code) return
    const submitBtn = referralBindForm.querySelector<HTMLButtonElement>('button[type="submit"], button:not([type])')
    referralBindInFlight = true
    if (submitBtn) submitBtn.disabled = true
    void fetch("/portal/api/referral/bind", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    })
      .then(async (res) => {
        const payload = (await res.json().catch(() => ({}))) as {
          ok?: boolean
          error?: string
          referral?: ReferralInfo
          tier?: TierInfo
        }
        if (!res.ok || !payload.ok) {
          const msgMap: Record<string, [string, string]> = {
            invalid_code: ["邀请码不存在，请核对后重试", "Invalid invite code"],
            cannot_invite_self: ["不能绑定自己的邀请码", "Cannot bind your own code"],
            circular_referral: ["不能与已邀请的好友互相绑定", "Mutual circular referral is not allowed"],
            already_topup_paid: ["你已完成过实付充值，无法再补绑邀请码", "Cannot bind after a qualifying paid top-up"],
            already_bound: ["当前账号已绑定过邀请码", "Already bound to an invite code"],
          }
          const pair = msgMap[payload.error || ""]
          throw new Error(pair ? (zh ? pair[0] : pair[1]) : zh ? "绑定失败，请稍后重试" : "Failed to bind code")
        }
        if (payload.referral) state.billing.referral = payload.referral
        if (payload.tier) state.billing.tier = payload.tier
        clearStoredRefCode()
        referralBindForm.reset()
        renderAll()
        showToast(zh ? "邀请码绑定成功！首次实付充值 ≥¥10 双方各得 +8%" : "Invite code bound! +8% bonus unlocked for your first ¥10+ top-up.")
      })
      .catch((e: unknown) => showToast(e instanceof Error ? e.message : zh ? "绑定失败" : "Bind failed"))
      .finally(() => {
        referralBindInFlight = false
        if (submitBtn) submitBtn.disabled = false
      })
  })

  const redeemForm = portalRoot.querySelector<HTMLFormElement>("[data-redeem-form]")
  redeemForm?.addEventListener("submit", (event) => {
    event.preventDefault()
    const code = String(new FormData(redeemForm).get("redeemCode") ?? "").trim()
    if (!code) return
    void fetch("/portal/api/redeem", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    })
      .then(async (res) => {
        if (!res.ok) {
          const err = (await res.json().catch(() => ({}))) as { error?: { message?: string } }
          throw new Error(err.error?.message || (zh ? "兑换码无效" : "Invalid voucher"))
        }
        redeemForm.reset()
        billsLoaded = false
        await hydrateMtokWallet()
        saveState(state)
        renderAll()
        showToast(zh ? "兑换成功，额度已更新" : "Voucher redeemed")
      })
      .catch((e: unknown) => showToast(e instanceof Error ? e.message : zh ? "兑换失败" : "Redeem failed"))
  })

  const keyForm = portalRoot.querySelector<HTMLFormElement>("[data-create-key-form]")
  const keyReveal = portalRoot.querySelector<HTMLElement>("[data-new-key-banner]")
  const keyRevealCode = portalRoot.querySelector<HTMLElement>("[data-new-key-value]")
  keyForm?.addEventListener("submit", (event) => {
    event.preventDefault()
    const formData = new FormData(keyForm)
    const name = String(formData.get("keyName") ?? "").trim()
    if (!name) return
    if (state.live && isCnHost && state.billing.connected) {
      void fetch("/portal/api/keys", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, expiresAtMs: null, organizationId: null, teamId: null, retainSecret: false }),
      })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error("create_failed"))))
        .then((created: { id: string; name: string; prefix: string; token: string }) => {
          state.keys.unshift({
            id: created.id,
            name: created.name,
            prefix: created.prefix,
            created: "",
            lastUsedZh: "有效",
            lastUsedEn: "Active",
            live: true,
          })
          saveState(state)
          keyForm.reset()
          if (keyReveal && keyRevealCode) {
            keyRevealCode.textContent = created.token
            keyReveal.hidden = false
          }
          renderAll()
          showToast(zh ? `已创建密钥「${created.name}」` : `Created "${created.name}"`)
        })
        .catch(() => showToast(zh ? "请先登录账单后台后再新建密钥" : "Please sign in to Billing first"))
      return
    }
    if (state.live) {
      showToast(
        zh
          ? "当前钱包会话未连接，请刷新页面或重新登录后再新建密钥。"
          : "Wallet session is not connected. Please refresh or sign in again to create API keys.",
      )
      return
    }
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
    showToast(zh ? `已创建密钥「${name}」` : `Created "${name}"`)
  })

  portalRoot.addEventListener("click", (event) => {
    const target = event.target as HTMLElement
    const copyBtn = target.closest<HTMLButtonElement>("[data-copy-text]")
    if (copyBtn) {
      const value =
        copyBtn.dataset.copyText === "__NEW_KEY__"
          ? keyRevealCode?.textContent ?? ""
          : copyBtn.dataset.copyText === "__ENDPOINT__"
            ? API_ENDPOINT
            : copyBtn.dataset.copyText === "__LOGIN_CMD__"
              ? LOGIN_CMD
              : copyBtn.dataset.copyText === "__REF_LINK__"
                ? (zh ? state.billing.referral?.inviteUrl : state.billing.referral?.inviteUrlEn || state.billing.referral?.inviteUrl) ?? ""
                : copyBtn.dataset.copyText === "__REF_CODE__"
                  ? state.billing.referral?.code ?? ""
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
      if (!id) return
      const host = state.hosts.find((h) => h.id === id)
      if (host?.live) {
        if (!getToken()) {
          showToast(zh ? "登录已过期，请重新登录" : "Session expired, please sign in again")
          return
        }
        revokeHost.disabled = true
        void hubFetch(`/api/hub/hosts/${encodeURIComponent(id)}/revoke`, { method: "POST" })
          .then(() => {
            state.hosts = state.hosts.filter((h) => h.id !== id)
            saveState(state)
            renderAll()
            showToast(zh ? "已删除这台电脑" : "Computer removed")
          })
          .catch(() => {
            revokeHost.disabled = false
            showToast(zh ? "删除电脑失败，请稍后重试" : "Failed to remove computer")
          })
        return
      }
      state.hosts = state.hosts.filter((h) => h.id !== id)
      saveState(state)
      renderAll()
      showToast(zh ? "已删除这台电脑" : "Computer removed")
      return
    }

    const revokeKey = target.closest<HTMLButtonElement>("[data-revoke-key]")
    if (revokeKey) {
      const id = revokeKey.dataset.revokeKey
      if (!id) return
      const key = state.keys.find((k) => k.id === id)
      if (key?.live) {
        revokeKey.disabled = true
        void fetch(`/portal/api/keys/${encodeURIComponent(id)}`, { method: "DELETE", credentials: "include" })
          .then((res) => {
            if (!res.ok) throw new Error(`http_${res.status}`)
            state.keys = state.keys.filter((k) => k.id !== id)
            saveState(state)
            renderAll()
            showToast(zh ? "已删除密钥" : "Key deleted")
          })
          .catch(() => {
            revokeKey.disabled = false
            showToast(zh ? "删除密钥失败，请刷新页面后重试" : "Failed to delete key")
          })
        return
      }
      state.keys = state.keys.filter((k) => k.id !== id)
      saveState(state)
      renderAll()
      showToast(zh ? "已删除密钥" : "Key deleted")
      return
    }

    const revokeSession = target.closest<HTMLButtonElement>("[data-revoke-session]")
    if (revokeSession) {
      const id = revokeSession.dataset.revokeSession
      if (!id) return
      const sess = state.sessions.find((s) => s.id === id)
      if (sess?.live) {
        if (!getToken()) {
          showToast(zh ? "登录已过期，请重新登录" : "Session expired, please sign in again")
          return
        }
        revokeSession.disabled = true
        void hubFetch(`/api/hub/account/sessions/${encodeURIComponent(id)}/revoke`, { method: "POST" })
          .then(() => {
            state.sessions = state.sessions.filter((s) => s.id !== id)
            saveState(state)
            renderAll()
            showToast(zh ? "已退出这台设备" : "Device logged out")
          })
          .catch(() => {
            revokeSession.disabled = false
            showToast(zh ? "退出设备失败，请稍后重试" : "Failed to log out device")
          })
        return
      }
      state.sessions = state.sessions.filter((s) => s.id !== id)
      saveState(state)
      renderAll()
      showToast(zh ? "已退出这台设备" : "Device logged out")
    }
  })

  portalRoot.querySelector<HTMLButtonElement>("[data-revoke-all-sessions]")?.addEventListener("click", (event) => {
    const btn = event.currentTarget as HTMLButtonElement
    if (state.live) {
      if (!getToken()) {
        showToast(zh ? "登录已过期，请重新登录" : "Session expired, please sign in again")
        return
      }
      const others = state.sessions.filter((s) => !s.current)
      if (others.length === 0) {
        showToast(zh ? "没有其他已登录设备" : "No other signed-in devices")
        return
      }
      btn.disabled = true
      void Promise.allSettled(
        others.map((s) =>
          hubFetch(`/api/hub/account/sessions/${encodeURIComponent(s.id)}/revoke`, { method: "POST" }).then(
            () => s.id,
          ),
        ),
      )
        .then((results) => {
          const revokedIds = new Set<string>()
          let failed = 0
          for (const res of results) {
            if (res.status === "fulfilled") revokedIds.add(res.value)
            else failed += 1
          }
          if (revokedIds.size > 0) {
            state.sessions = state.sessions.filter((s) => !revokedIds.has(s.id))
            saveState(state)
            renderAll()
          }
          if (failed === 0) {
            showToast(zh ? "已退出其他所有设备" : "Logged out other devices")
          } else if (revokedIds.size > 0) {
            showToast(
              zh
                ? `已退出 ${revokedIds.size} 台设备，另有 ${failed} 台退出失败，请重试`
                : `Logged out ${revokedIds.size} device(s); ${failed} failed, please retry`,
            )
          } else {
            showToast(zh ? "退出其他设备失败，请稍后重试" : "Failed to log out other devices")
          }
        })
        .finally(() => {
          btn.disabled = false
        })
      return
    }
    state.sessions = state.sessions.filter((s) => s.current)
    saveState(state)
    renderAll()
    showToast(zh ? "已退出其他所有设备" : "Logged out other devices")
  })

  portalRoot.querySelector<HTMLSelectElement>("[data-pref-model]")?.addEventListener("change", (event) => {
    state.prefs.defaultModel = (event.target as HTMLSelectElement).value
    saveState(state)
    showToast(zh ? "已保存" : "Saved")
  })
  portalRoot.querySelector<HTMLSelectElement>("[data-pref-effort]")?.addEventListener("change", (event) => {
    state.prefs.reasoningEffort = (event.target as HTMLSelectElement).value
    saveState(state)
    showToast(zh ? "已保存" : "Saved")
  })

  portalRoot.querySelector<HTMLButtonElement>("[data-export-account]")?.addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = isCnHost ? "miao-biz-account.json" : "mtty-dev-account.json"
    a.click()
    URL.revokeObjectURL(url)
    showToast(zh ? "已导出数据" : "Exported")
  })

  renderAll()
}
