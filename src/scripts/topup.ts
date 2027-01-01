// Client controller for the Miao Cloud Membership & Permanent Credit Top-Up page (/account/topup).
// Supports:
//   1. Miao Cloud one-time membership plans (Monthly ¥19 / Quarterly ¥49 / Annual ¥179)
//   2. Permanent credit top-up (¥0.01+, Cloud 6.0折 / Free 8.5折)
//   3. Mobile app fragment token handoff (#hub_token=...) & miao://wallet-refresh return
//   4. Alipay checkout confirmation & voucher redemption
export {}

interface TopupPackageDto {
  id: string
  name: string
  quota: string
  price: string
  currency: string
  enabled: boolean
  sortOrder: number
}

interface PaymentChannelDto {
  id: string
  name: string
  kind: string
  enabled: boolean
  sortOrder: number
  methods: string[]
}

interface TopupPayDto {
  kind: string
  action: string
  method: string
  params: Record<string, string>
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

const PLANS: Record<string, { id: string; nameZh: string; nameEn: string; price: number; days: number }> = {
  cloud_month: { id: "cloud_month", nameZh: "Miao Cloud 月卡（30 天）", nameEn: "Miao Cloud Monthly (30d)", price: 19, days: 30 },
  cloud_quarter: { id: "cloud_quarter", nameZh: "Miao Cloud 季卡（90 天）", nameEn: "Miao Cloud Quarterly (90d)", price: 49, days: 90 },
  cloud_year: { id: "cloud_year", nameZh: "Miao Cloud 年卡（365 天）", nameEn: "Miao Cloud Annual (365d)", price: 179, days: 365 },
}

const isCnHost = /(^|\.)miao\.biz$/i.test(window.location.hostname)
const CONSOLE_URL = isCnHost ? "https://my.miao.biz" : "https://my.mtty.dev"

function submitTopupPayment(pay: TopupPayDto): void {
  const parsed = new URL(pay.action)
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("Invalid payment gateway URL")
  }
  if (pay.method.toUpperCase() === "GET") {
    for (const [k, v] of Object.entries(pay.params ?? {})) {
      parsed.searchParams.set(k, v)
    }
    window.location.assign(parsed.toString())
    return
  }
  const form = document.createElement("form")
  form.method = "POST"
  form.action = pay.action
  form.style.display = "none"
  for (const [k, v] of Object.entries(pay.params ?? {})) {
    const input = document.createElement("input")
    input.type = "hidden"
    input.name = k
    input.value = v
    form.appendChild(input)
  }
  document.body.appendChild(form)
  form.submit()
  form.remove()
}

const root = document.querySelector<HTMLElement>("[data-topup-page]")
if (root) {
  const zh = root.dataset.lang === "zh"
  const accountHref = root.dataset.accountHref || (zh ? "/zh/account/" : "/account/")
  const signInHref = root.dataset.signinHref || (zh ? "/zh/account/sign-in" : "/account/sign-in")
  const sym = "¥"

  const checkoutCard = root.querySelector<HTMLElement>("[data-topup-card]")
  const resultCard = root.querySelector<HTMLElement>("[data-topup-result]")
  const resultIcon = root.querySelector<HTMLElement>("[data-result-icon]")
  const resultSpinner = root.querySelector<HTMLElement>("[data-result-spinner]")
  const resultCheck = root.querySelector<HTMLElement>("[data-result-check]")
  const resultInfo = root.querySelector<HTMLElement>("[data-result-info]")
  const resultTitle = root.querySelector<HTMLElement>("[data-result-title]")
  const resultAmount = root.querySelector<HTMLElement>("[data-result-amount]")
  const resultDesc = root.querySelector<HTMLElement>("[data-result-desc]")
  const resultMeta = root.querySelector<HTMLElement>("[data-result-meta]")
  const resultMethod = root.querySelector<HTMLElement>("[data-result-method]")
  const resultOrderRow = root.querySelector<HTMLElement>("[data-result-order-row]")
  const resultOrder = root.querySelector<HTMLElement>("[data-result-order]")
  const resultStatus = root.querySelector<HTMLElement>("[data-result-status]")
  const resultCountdown = root.querySelector<HTMLElement>("[data-result-countdown]")
  const resultAccountLink = root.querySelector<HTMLAnchorElement>("[data-result-account]")
  const resultContinueBtn = root.querySelector<HTMLButtonElement>("[data-result-continue]")

  const modeTabs = root.querySelectorAll<HTMLButtonElement>("[data-buy-mode]")
  const membershipPanel = root.querySelector<HTMLElement>("[data-membership-panel]")
  const topupPanel = root.querySelector<HTMLElement>("[data-topup-panel]")
  const planCards = root.querySelectorAll<HTMLButtonElement>("[data-plan-id]")

  const presets = root.querySelectorAll<HTMLButtonElement>("[data-amount-preset]")
  const amountInput = root.querySelector<HTMLInputElement>("[data-amount-input]")
  const methodBtns = root.querySelectorAll<HTMLButtonElement>("[data-pay-method]")
  const estimateEl = root.querySelector<HTMLElement>("[data-token-estimate]")
  const tierHintEl = root.querySelector<HTMLElement>("[data-topup-tier-hint]")
  const rateBadgeEl = root.querySelector<HTMLElement>("[data-topup-rate-badge]")
  const mobileAlipayTip = root.querySelector<HTMLElement>("[data-mobile-alipay-tip]")
  const wechatPayTip = root.querySelector<HTMLElement>("[data-wechat-pay-tip]")
  const signinBar = root.querySelector<HTMLElement>("[data-topup-signin-bar]")
  const accountBar = root.querySelector<HTMLElement>("[data-topup-account-bar]")
  const accountNameEl = root.querySelector<HTMLElement>("[data-topup-account-name]")
  const switchAccountBtn = root.querySelector<HTMLButtonElement>("[data-topup-switch-account]")
  const summaryAccountRow = root.querySelector<HTMLElement>("[data-summary-account-row]")
  const summaryAccountName = root.querySelector<HTMLElement>("[data-summary-account-name]")
  const summaryPlanRow = root.querySelector<HTMLElement>("[data-summary-plan-row]")
  const summaryPlanName = root.querySelector<HTMLElement>("[data-summary-plan-name]")
  const summaryItemLabel = root.querySelector<HTMLElement>("[data-summary-item-label]")
  const summaryEl = root.querySelector<HTMLElement>("[data-summary-amount]")
  const summaryNotesEl = root.querySelector<HTMLElement>("[data-summary-notes]")
  const submitBtn = root.querySelector<HTMLButtonElement>("[data-pay-submit]")
  const noticeEl = root.querySelector<HTMLElement>("[data-pay-notice]")
  const redeemForm = root.querySelector<HTMLFormElement>("[data-topup-redeem]")
  const redeemInput = root.querySelector<HTMLInputElement>("[data-redeem-input]")
  const redeemSubmitBtn = root.querySelector<HTMLButtonElement>("[data-redeem-submit]")
  const toastEl = root.querySelector<HTMLElement>("[data-topup-toast]")

  for (const link of root.querySelectorAll<HTMLAnchorElement>("[data-console-link]")) {
    link.href = CONSOLE_URL
  }

  const initialTab = new URLSearchParams(window.location.search).get("mode")?.toLowerCase()
    || new URLSearchParams(window.location.search).get("tab")?.toLowerCase()
  let buyMode: "membership" | "topup" = initialTab === "topup" ? "topup" : "membership"
  let selectedPlanId: keyof typeof PLANS = "cloud_month"
  let selectedAmount = 20
  let selectedMethod: "wxpay" | "alipay" = "alipay"
  let livePackages: TopupPackageDto[] = []
  let liveChannels: PaymentChannelDto[] = []
  let walletSignedIn = false
  let walletUserName = ""
  let membership: MembershipInfo | null = null
  let alipayDirectEnabled = false
  let alipayWapEnabled = false

  const isMobileUa = /iphone|ipad|android|mobile|micromessenger|qq\//i.test(navigator.userAgent)
  const isWechatUa = /micromessenger/i.test(navigator.userAgent)
  let walletChecked = !isCnHost
  if (wechatPayTip) wechatPayTip.hidden = !isWechatUa

  const buildSignInUrl = () => {
    const nextPath = `${window.location.pathname}${window.location.search}${window.location.hash}`
    return `${signInHref}?next=${encodeURIComponent(nextPath)}`
  }

  const RETURN_APP_KEY = "miao.topup.return_app"
  const HUB_TOKEN_KEY = "mtty.account.hub.token.v1"
  const PORTAL_STORAGE_KEY = "mtty.account.portal.v1"

  const isFromApp = (() => {
    try {
      const searchSource = new URLSearchParams(window.location.search).get("source")?.trim().toLowerCase()
      if (searchSource === "ios" || searchSource === "app") {
        sessionStorage.setItem(RETURN_APP_KEY, "1")
        return true
      }
      return sessionStorage.getItem(RETURN_APP_KEY) === "1"
    } catch {
      return false
    }
  })()

  // Consume one-way bearer handoff from the Miao mobile app via URL fragment (#hub_token=...)
  if (isCnHost && window.location.hash.length > 1) {
    try {
      const hashParams = new URLSearchParams(window.location.hash.slice(1))
      const handoffToken = hashParams.get("hub_token")?.trim() || ""
      if (handoffToken && handoffToken.split(".").length === 3) {
        const previousToken = localStorage.getItem(HUB_TOKEN_KEY)
        localStorage.setItem(HUB_TOKEN_KEY, handoffToken)
        sessionStorage.setItem(HUB_TOKEN_KEY, handoffToken)
        if (previousToken && previousToken !== handoffToken) {
          localStorage.removeItem(PORTAL_STORAGE_KEY)
        }
        window.dispatchEvent(new CustomEvent("mtty-account-change"))
        hashParams.delete("hub_token")
        const restHash = hashParams.toString()
        const cleanUrl = `${window.location.pathname}${window.location.search}${restHash ? `#${restHash}` : ""}`
        window.history.replaceState(null, "", cleanUrl)
      }
    } catch {
      // ignore storage restrictions
    }
  }

  if (isFromApp && resultAccountLink) {
    resultAccountLink.href = "miao://wallet-refresh"
    resultAccountLink.textContent = zh ? "返回 Miao 查看最新状态" : "Return to Miao"
  }

  let toastTimer: number | undefined
  let redirectTimer: number | undefined
  const clearAutoRedirect = () => {
    if (redirectTimer !== undefined) {
      window.clearInterval(redirectTimer)
      redirectTimer = undefined
    }
  }

  const startAutoRedirect = (seconds: number) => {
    clearAutoRedirect()
    let left = seconds
    const targetHref = isFromApp ? "miao://wallet-refresh" : accountHref
    const render = () => {
      if (!resultCountdown) return
      resultCountdown.textContent = isFromApp
        ? zh
          ? `${left} 秒后自动返回 Miao…`
          : `Returning to Miao in ${left}s…`
        : zh
          ? `${left} 秒后自动返回账户页面…`
          : `Returning to your account in ${left}s…`
      resultCountdown.hidden = false
    }
    render()
    redirectTimer = window.setInterval(() => {
      left -= 1
      if (left <= 0) {
        clearAutoRedirect()
        window.location.assign(targetHref)
        return
      }
      render()
    }, 1000)
  }

  const showResultView = (opts: {
    state: "loading" | "success" | "info"
    title: string
    desc: string
    amount?: string
    method?: string
    orderId?: string
    statusText?: string
    autoRedirectSeconds?: number
  }) => {
    clearAutoRedirect()
    if (checkoutCard) checkoutCard.hidden = true
    if (resultCard) resultCard.hidden = false
    if (resultIcon) {
      resultIcon.classList.toggle("is-loading", opts.state === "loading")
      resultIcon.classList.toggle("is-success", opts.state === "success")
      resultIcon.classList.toggle("is-info", opts.state === "info")
    }
    if (resultSpinner) resultSpinner.hidden = opts.state !== "loading"
    if (resultCheck) resultCheck.hidden = opts.state !== "success"
    if (resultInfo) resultInfo.hidden = opts.state !== "info"
    if (resultTitle) resultTitle.textContent = opts.title
    if (resultDesc) resultDesc.textContent = opts.desc
    if (resultAmount) {
      if (opts.amount) {
        resultAmount.textContent = opts.amount
        resultAmount.hidden = false
      } else {
        resultAmount.hidden = true
      }
    }
    if (resultMeta) {
      const showMeta = Boolean(opts.method || opts.orderId || opts.statusText)
      resultMeta.hidden = !showMeta
      if (resultMethod && opts.method) resultMethod.textContent = opts.method
      if (resultOrderRow && resultOrder) {
        if (opts.orderId) {
          resultOrder.textContent = opts.orderId
          resultOrderRow.hidden = false
        } else {
          resultOrderRow.hidden = true
        }
      }
      if (resultStatus && opts.statusText) resultStatus.textContent = opts.statusText
    }
    if (resultCountdown) resultCountdown.hidden = true
    if (opts.autoRedirectSeconds && opts.autoRedirectSeconds > 0) {
      startAutoRedirect(opts.autoRedirectSeconds)
    }
  }

  resultContinueBtn?.addEventListener("click", () => {
    clearAutoRedirect()
    if (resultCard) resultCard.hidden = true
    if (checkoutCard) checkoutCard.hidden = false
    hideNotice()
  })

  const showToast = (msg: string) => {
    if (!toastEl) return
    toastEl.textContent = msg
    toastEl.hidden = false
    window.clearTimeout(toastTimer)
    toastTimer = window.setTimeout(() => {
      toastEl.hidden = true
    }, 3000)
  }

  const showNotice = (msg: string, tone: "info" | "error" | "success" = "info") => {
    if (!noticeEl) return
    noticeEl.textContent = msg
    noticeEl.classList.toggle("is-error", tone === "error")
    noticeEl.classList.toggle("is-success", tone === "success")
    noticeEl.hidden = false
  }

  const hideNotice = () => {
    if (noticeEl) noticeEl.hidden = true
  }

  const formatAmount = (val: number) => (Number.isFinite(val) && val > 0 ? val.toFixed(2) : "0.00")

  const formatTokens = (millions: number) => {
    if (millions >= 1000) return `${+(millions / 1000).toFixed(2)}B`
    if (millions >= 1) return `${+millions.toFixed(2)}M`
    return `${Math.round(millions * 1000)}K`
  }

  const formatPlanLabel = (m: MembershipInfo | null): string => {
    if (!m) return zh ? "免费版" : "Miao Free"
    if (m.isAdmin) return zh ? "管理员 · 不受限制" : "Admin · Unlimited"
    if (m.plan === "cloud") {
      const rem = m.daysRemaining !== null ? (zh ? `（剩 ${m.daysRemaining} 天）` : ` (${m.daysRemaining}d left)`) : ""
      return (zh ? "Miao Cloud 会员" : "Miao Cloud") + rem
    }
    if (m.plan === "cloud_trial") {
      const rem = m.daysRemaining !== null ? (zh ? `（剩 ${m.daysRemaining} 天）` : ` (${m.daysRemaining}d left)`) : ""
      return (zh ? "14 天云服务试用" : "14-Day Trial") + rem
    }
    return zh ? "免费版 · 8.5 折" : "Miao Free · 15% off"
  }

  const syncUi = () => {
    for (const tab of modeTabs) {
      const active = tab.dataset.buyMode === buyMode
      tab.classList.toggle("is-active", active)
      tab.setAttribute("aria-selected", String(active))
    }
    if (membershipPanel) membershipPanel.hidden = buyMode !== "membership"
    if (topupPanel) topupPanel.hidden = buyMode !== "topup"

    for (const card of planCards) {
      const active = card.dataset.planId === selectedPlanId
      card.classList.toggle("is-active", active)
      card.setAttribute("aria-checked", String(active))
    }

    const rounded = Math.round(selectedAmount * 100) / 100
    const topupValid = Number.isFinite(selectedAmount) && rounded >= 0.01
    for (const btn of presets) {
      const val = Number(btn.dataset.amountPreset)
      btn.classList.toggle("is-active", val === rounded)
      btn.setAttribute("aria-pressed", String(val === rounded))
    }
    for (const btn of methodBtns) {
      const active = btn.dataset.payMethod === selectedMethod
      btn.classList.toggle("is-active", active)
      btn.setAttribute("aria-checked", String(active))
    }

    const activePlan = PLANS[selectedPlanId] ?? PLANS.cloud_month
    const dueAmount = buyMode === "membership" ? activePlan.price : rounded
    const valid = buyMode === "membership" ? true : topupValid
    const formatted = `${sym}${formatAmount(dueAmount)}`

    if (summaryItemLabel) {
      summaryItemLabel.textContent =
        buyMode === "membership"
          ? zh
            ? activePlan.nameZh
            : activePlan.nameEn
          : zh
            ? "永久算力加油包"
            : "Permanent Credit Top-up"
    }
    if (summaryEl) summaryEl.textContent = formatted

    if (summaryNotesEl) {
      if (buyMode === "membership") {
        summaryNotesEl.innerHTML = zh
          ? `<li>单次买断时长，绝不自动续费，到期静默回退免费版</li>
             <li>开通即享每月 ¥20 官网标准价算力池（闲时最高当 ¥40）+ 加油包 6.0 折</li>
             <li>全端（macOS / Windows / iOS / Android）自动同步，零 Apple 抽成</li>`
          : `<li>One-time purchase, never auto-renews, gracefully returns to Free</li>
             <li>Includes ¥20/mo list-price compute pool (up to ¥40 off-peak) + 40% off top-ups</li>
             <li>Synced across macOS / Windows / iOS / Android with zero app-store markup</li>`
      } else {
        summaryNotesEl.innerHTML = zh
          ? `<li>按实际 token 用量扣费，余额永不过期，会员到期后照常使用</li>
             <li>先扣当月赠送算力池（按 10 折计量），用完再扣永久加油包</li>
             <li>Miao Cloud 会员直享 6.0 折，非会员按官网 8.5 折计费</li>`
          : `<li>Pay per token, balance never expires even after membership ends</li>
             <li>Monthly compute pool is consumed first, followed by permanent balance</li>
             <li>40% off for Miao Cloud members, 15% off on Free tier</li>`
      }
    }

    const canTransact = isCnHost && walletChecked && walletSignedIn
    if (accountBar) accountBar.hidden = !canTransact
    if (accountNameEl) accountNameEl.textContent = walletUserName || (zh ? "已登录账号" : "Signed-in account")
    if (summaryAccountRow) summaryAccountRow.hidden = !canTransact
    if (summaryAccountName) summaryAccountName.textContent = walletUserName || (zh ? "已登录账号" : "Signed-in account")
    if (summaryPlanRow) summaryPlanRow.hidden = !canTransact
    if (summaryPlanName) summaryPlanName.textContent = formatPlanLabel(membership)

    if (redeemInput) {
      redeemInput.disabled = !canTransact
      redeemInput.placeholder = canTransact
        ? redeemInput.dataset.placeholderSignedIn || (zh ? "有兑换码？粘贴到这里兑换" : "Have a voucher code?")
        : redeemInput.dataset.placeholderSignedOut || (zh ? "请先登录后使用兑换码" : "Sign in to redeem a voucher")
    }
    if (redeemSubmitBtn) redeemSubmitBtn.disabled = !canTransact

    if (submitBtn) {
      if (isCnHost && !walletChecked) {
        submitBtn.disabled = true
        submitBtn.textContent = zh ? "正在校验登录状态…" : "Checking account…"
      } else if (isCnHost && !walletSignedIn) {
        submitBtn.disabled = false
        submitBtn.textContent = zh ? "前往登录并继续支付 →" : "Sign in to continue →"
      } else if (buyMode === "membership" && membership?.isAdmin) {
        submitBtn.disabled = true
        submitBtn.textContent = zh ? "管理员账号已享无限权限，无需购买" : "Admin account already has unlimited access"
      } else {
        submitBtn.disabled = !valid
        const methodLabel =
          selectedMethod === "wxpay"
            ? zh
              ? "前往微信支付"
              : "Pay with WeChat Pay"
            : zh
              ? "前往支付宝支付"
              : "Pay with Alipay"
        submitBtn.textContent = valid ? `${methodLabel} ${formatted}` : zh ? "请输入有效金额（最低 ¥0.01）" : "Minimum amount ¥0.01"
      }
    }

    const activeDiscount = membership?.isCloudActive ? 6.0 : 8.5
    if (rateBadgeEl) {
      if (membership?.isAdmin) {
        rateBadgeEl.textContent = zh ? "管理员 · 不受限制" : "Admin · Unlimited"
      } else if (membership?.isCloudActive) {
        rateBadgeEl.textContent = zh ? "当前会员专享：6.0 折" : "Cloud Member: 40% off"
      } else {
        rateBadgeEl.textContent = zh ? "当前免费版：8.5 折（会员 6.0 折）" : "Free: 15% off (Cloud: 40% off)"
      }
    }
    if (tierHintEl) {
      if (membership?.isAdmin) {
        tierHintEl.textContent = zh
          ? "当前为管理员账号，所有云服务与模型调用均不受限制。"
          : "Admin account: all cloud services and model usage are unrestricted."
      } else if (membership?.isCloudActive) {
        tierHintEl.textContent = zh
          ? "你已享受 Miao Cloud 6.0 折加油包底价！消耗时先扣每月赠送的 ¥20 标准价算力池，用完再扣永久余额。"
          : "Miao Cloud active: permanent top-ups are billed at 40% off list price after your ¥20/mo compute pool."
      } else {
        tierHintEl.textContent = zh
          ? "当前免费版加油包按官网 8.5 折计费；切换上方开通 Miao Cloud（¥19/月）立享 6.0 折并每月白得 ¥20 标准价算力池。"
          : "Free tier top-ups are 15% off list price. Upgrade to Miao Cloud (¥19/mo) for 40% off + ¥20/mo compute pool."
      }
    }
    if (estimateEl) {
      if (!topupValid) {
        estimateEl.textContent = zh ? "单笔充值金额最低 ¥0.01，最高不设限" : "Minimum ¥0.01, no upper limit"
      } else {
        const discRatio = activeDiscount / 10
        const inputStr = formatTokens(rounded / (2 * discRatio))
        const outputStr = formatTokens(rounded / (8 * discRatio))
        estimateEl.textContent = zh
          ? `按当前 ${activeDiscount} 折估算：约可调用 DeepSeek-V4.1-Flash 高峰 ${inputStr} 输入 或 ${outputStr} 输出 tokens（闲时翻倍）`
          : `At ${Math.round((10 - activeDiscount) * 10)}% off: ≈ ${inputStr} input or ${outputStr} output tokens on DeepSeek-V4.1-Flash peak (2× off-peak)`
      }
    }

    if (mobileAlipayTip) {
      mobileAlipayTip.hidden = !(isMobileUa && !isWechatUa && selectedMethod === "alipay" && !alipayWapEnabled)
    }
    if (signinBar) {
      signinBar.hidden = !(isCnHost && walletChecked && !walletSignedIn)
    }
  }

  for (const tab of modeTabs) {
    tab.addEventListener("click", () => {
      buyMode = tab.dataset.buyMode === "topup" ? "topup" : "membership"
      hideNotice()
      syncUi()
    })
  }

  for (const card of planCards) {
    card.addEventListener("click", () => {
      const pid = card.dataset.planId || "cloud_month"
      if (pid in PLANS) {
        selectedPlanId = pid as keyof typeof PLANS
      }
      hideNotice()
      syncUi()
    })
  }

  for (const btn of presets) {
    btn.addEventListener("click", () => {
      selectedAmount = Number(btn.dataset.amountPreset) || 20
      if (amountInput) amountInput.value = String(selectedAmount)
      hideNotice()
      syncUi()
    })
  }

  amountInput?.addEventListener("input", () => {
    const parsed = Number(amountInput.value)
    selectedAmount = Number.isFinite(parsed) ? parsed : 0
    hideNotice()
    syncUi()
  })

  for (const btn of methodBtns) {
    btn.addEventListener("click", () => {
      selectedMethod = btn.dataset.payMethod === "alipay" ? "alipay" : "wxpay"
      hideNotice()
      syncUi()
    })
  }

  const getHubToken = (): string | null => {
    try {
      const persistent = localStorage.getItem(HUB_TOKEN_KEY)
      if (persistent) return persistent
      const legacy = sessionStorage.getItem(HUB_TOKEN_KEY)
      if (legacy) {
        localStorage.setItem(HUB_TOKEN_KEY, legacy)
        return legacy
      }
      return null
    } catch {
      try {
        return sessionStorage.getItem(HUB_TOKEN_KEY)
      } catch {
        return null
      }
    }
  }

  const clearWebSession = () => {
    try {
      localStorage.removeItem(HUB_TOKEN_KEY)
      sessionStorage.removeItem(HUB_TOKEN_KEY)
      const raw = localStorage.getItem(PORTAL_STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, unknown>
        parsed.signedIn = false
        parsed.live = false
        localStorage.setItem(PORTAL_STORAGE_KEY, JSON.stringify(parsed))
      }
    } catch {
      // ignore
    }
    window.dispatchEvent(new CustomEvent("mtty-account-change"))
  }

  const readStoredHandle = (): string => {
    try {
      const raw = localStorage.getItem(PORTAL_STORAGE_KEY)
      if (!raw) return ""
      const parsed = JSON.parse(raw) as { profile?: { handle?: string; name?: string; email?: string } }
      return parsed.profile?.handle || parsed.profile?.name || parsed.profile?.email || ""
    } catch {
      return ""
    }
  }

  const resetWalletState = () => {
    walletSignedIn = false
    walletUserName = ""
    membership = null
    livePackages = []
    liveChannels = []
  }

  const authHeaders = (json = false): Record<string, string> => {
    const headers: Record<string, string> = {}
    if (json) headers["Content-Type"] = "application/json"
    const hubToken = getHubToken()
    if (hubToken) headers.Authorization = `Bearer ${hubToken}`
    return headers
  }

  switchAccountBtn?.addEventListener("click", async () => {
    clearWebSession()
    resetWalletState()
    if (isCnHost) {
      try {
        await fetch("/portal/api/logout", { method: "POST", credentials: "include" })
      } catch {
        // ignore
      }
    }
    window.location.assign(buildSignInUrl())
  })

  const ensureWalletReady = async (): Promise<boolean> => {
    if (!isCnHost) {
      walletChecked = true
      syncUi()
      return false
    }

    const loadAlipayStatus = async () => {
      try {
        const aRes = await fetch("/portal/api/alipay/status", { credentials: "include" })
        if (!aRes.ok) return
        const status = (await aRes.json()) as { enabled?: boolean; wapEnabled?: boolean }
        alipayDirectEnabled = Boolean(status.enabled)
        alipayWapEnabled = Boolean(status.wapEnabled)
      } catch {
        // ignore
      }
    }

    try {
      const hubToken = getHubToken()
      if (!hubToken) {
        resetWalletState()
        await loadAlipayStatus()
        walletChecked = true
        syncUi()
        return false
      }

      let refCode = ""
      try {
        const fromUrl = new URLSearchParams(window.location.search).get("ref")
        const rawRef = fromUrl || localStorage.getItem("miao_ref_code") || ""
        const clean = rawRef.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 16)
        if (clean.length >= 4) refCode = clean
      } catch {
        refCode = ""
      }

      const [ssoRes] = await Promise.all([
        fetch("/portal/api/sso", {
          method: "POST",
          credentials: "include",
          headers: {
            Authorization: `Bearer ${hubToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(refCode ? { refCode } : {}),
        }),
        loadAlipayStatus(),
      ])

      if (!ssoRes.ok) {
        if (ssoRes.status === 401) clearWebSession()
        resetWalletState()
        walletChecked = true
        syncUi()
        return false
      }

      const ssoJson = (await ssoRes.json().catch(() => ({}))) as {
        userName?: string
        membership?: MembershipInfo
      }
      walletSignedIn = true
      walletUserName = readStoredHandle() || ssoJson.userName || ""
      if (ssoJson.membership) membership = ssoJson.membership

      const [pRes, cRes] = await Promise.all([
        fetch("/portal/api/topup/packages", { credentials: "include" }),
        fetch("/portal/api/topup/channels", { credentials: "include" }),
      ])
      if (pRes.ok) {
        const pkgs = (await pRes.json()) as TopupPackageDto[]
        livePackages = pkgs.filter((p) => p.enabled)
      }
      if (cRes.ok) {
        const chs = (await cRes.json()) as PaymentChannelDto[]
        liveChannels = chs.filter((c) => c.enabled)
      }
      walletChecked = true
      syncUi()
      return true
    } catch {
      resetWalletState()
      walletChecked = true
      syncUi()
      return false
    }
  }

  const handleAlipayReturn = async () => {
    if (!isCnHost) return
    const params = new URLSearchParams(window.location.search)
    const orderId = params.get("out_trade_no")?.trim()
    if (params.get("alipay_return") !== "1" || !orderId) return

    const cleanUrl = `${window.location.pathname}${window.location.hash}`
    window.history.replaceState(null, "", cleanUrl)

    const isSub = orderId.startsWith("sub_")
    showResultView({
      state: "loading",
      title: zh ? "正在确认付款结果…" : "Confirming Alipay payment…",
      desc: isSub
        ? zh
          ? "正在核验支付并为你开通 Miao Cloud 权益与当月算力池…"
          : "Verifying payment and activating Miao Cloud benefits…"
        : zh
          ? "正在与支付宝核验入账状态，请稍候片刻。"
          : "Verifying your payment and updating your wallet balance.",
      method: zh ? "支付宝" : "Alipay",
      orderId,
      statusText: zh ? "核验中" : "Verifying",
    })
    await ensureWalletReady()

    for (let attempt = 0; attempt < 6; attempt += 1) {
      try {
        const res = await fetch("/portal/api/alipay/confirm", {
          method: "POST",
          credentials: "include",
          headers: authHeaders(true),
          body: JSON.stringify({ orderId }),
        })
        if (res.ok) {
          const data = (await res.json()) as {
            status?: string
            amount?: string
            kind?: string
            planName?: string
            days?: number
            membership?: MembershipInfo
          }
          if (data.membership) membership = data.membership
          if (data.status === "paid") {
            const amt = data.amount ? `¥${data.amount}` : ""
            if (data.kind === "membership" || isSub) {
              const pName = data.planName || (zh ? "Miao Cloud 云服务会员" : "Miao Cloud")
              showResultView({
                state: "success",
                title: zh ? `${pName} 开通成功` : `${pName} Activated`,
                amount: data.days ? `+${data.days}${zh ? " 天" : " days"}` : amt || undefined,
                desc: zh
                  ? "多机高速远程、跨端云同步、当月 ¥20 标准价算力池及永久包 6.0 折已全部即时生效。"
                  : "Multi-host relay, encrypted sync, ¥20/mo compute pool, and 40% off top-ups are now active.",
                method: zh ? "支付宝" : "Alipay",
                orderId,
                statusText: zh ? "已即时生效 · 不自动续费" : "Active · No auto-renew",
                autoRedirectSeconds: 3,
              })
            } else {
              showResultView({
                state: "success",
                title: zh ? "算力加油包充值成功" : "Top-up successful",
                amount: amt ? `+${amt}` : undefined,
                desc: zh
                  ? "款项已实时入账到你的 miao 永久算力钱包，余额永不过期。"
                  : "Your miao permanent wallet has been credited and never expires.",
                method: zh ? "支付宝" : "Alipay",
                orderId,
                statusText: zh ? "已实时入账 · 余额永久有效" : "Credited · Never expires",
                autoRedirectSeconds: 3,
              })
            }
            return
          }
        }
      } catch {
        // retry shortly
      }
      await new Promise((resolve) => window.setTimeout(resolve, 1200))
    }

    showResultView({
      state: "info",
      title: zh ? "支付结果同步中" : "Syncing payment status",
      desc: zh
        ? "如已完成支付宝扣款，权益与余额通常会在数秒内自动到账。"
        : "If your Alipay payment completed, your credit/plan will appear within seconds.",
      method: zh ? "支付宝" : "Alipay",
      orderId,
      statusText: zh ? "异步入账确认中" : "Confirming asynchronously",
      autoRedirectSeconds: 5,
    })
  }

  if (isCnHost) {
    const params = new URLSearchParams(window.location.search)
    if (params.get("alipay_return") === "1" && params.get("out_trade_no")?.trim()) {
      void handleAlipayReturn()
    } else {
      void ensureWalletReady()
    }
  }

  submitBtn?.addEventListener("click", async () => {
    hideNotice()
    if (!isCnHost) {
      showNotice(
        zh
          ? `人民币在线支付请在国内版 miao.biz 使用，或前往 ${CONSOLE_URL} 完成支付。`
          : `CNY checkout is served on miao.biz, or visit ${CONSOLE_URL}.`,
      )
      return
    }

    if (!walletChecked) await ensureWalletReady()
    if (!walletSignedIn || !getHubToken()) {
      window.location.assign(buildSignInUrl())
      return
    }

    if (selectedMethod === "wxpay") {
      showNotice(
        zh
          ? "微信支付商户正在接入中，当前请先选择「支付宝」完成实时支付，或使用下方兑换码入账。"
          : "WeChat Pay is being connected. Please select Alipay for instant checkout, or redeem a voucher below.",
      )
      return
    }

    if (buyMode === "membership") {
      if (!alipayDirectEnabled) {
        showNotice(zh ? "当前支付宝通道未就绪，请稍后重试。" : "Alipay channel is unavailable right now.", "error")
        return
      }
      const plan = PLANS[selectedPlanId] ?? PLANS.cloud_month
      const originalText = submitBtn.textContent ?? ""
      submitBtn.disabled = true
      submitBtn.textContent = zh ? "正在跳转支付宝收银台…" : "Redirecting to Alipay…"
      try {
        const createRes = await fetch("/portal/api/alipay/create", {
          method: "POST",
          credentials: "include",
          headers: authHeaders(true),
          body: JSON.stringify({ kind: "membership", planId: plan.id, lang: zh ? "zh" : "en" }),
        })
        if (!createRes.ok) {
          const err = (await createRes.json().catch(() => ({}))) as { error?: string; detail?: string }
          throw new Error(err.detail || err.error || (zh ? "创建会员订单失败" : "Failed to create membership order"))
        }
        const data = (await createRes.json()) as { pay?: TopupPayDto }
        if (!data.pay) throw new Error(zh ? "未获取到支付宝收银台参数" : "Missing Alipay payload")
        submitTopupPayment(data.pay)
      } catch (e) {
        showNotice(e instanceof Error ? e.message : zh ? "发起支付宝支付失败，请重试" : "Alipay checkout failed", "error")
        submitBtn.disabled = false
        submitBtn.textContent = originalText
      }
      return
    }

    const rounded = Math.round(selectedAmount * 100) / 100
    if (!Number.isFinite(selectedAmount) || rounded < 0.01) return

    if (alipayDirectEnabled) {
      const originalText = submitBtn.textContent ?? ""
      submitBtn.disabled = true
      submitBtn.textContent = zh ? "正在跳转支付宝收银台…" : "Redirecting to Alipay…"
      try {
        const createRes = await fetch("/portal/api/alipay/create", {
          method: "POST",
          credentials: "include",
          headers: authHeaders(true),
          body: JSON.stringify({ kind: "topup", amount: rounded.toFixed(2), lang: zh ? "zh" : "en" }),
        })
        if (!createRes.ok) {
          const err = (await createRes.json().catch(() => ({}))) as { error?: string; detail?: string }
          throw new Error(err.detail || err.error || (zh ? "创建支付宝订单失败" : "Failed to create Alipay order"))
        }
        const data = (await createRes.json()) as { pay?: TopupPayDto }
        if (!data.pay) throw new Error(zh ? "未获取到支付宝收银台参数" : "Missing Alipay payload")
        submitTopupPayment(data.pay)
      } catch (e) {
        showNotice(e instanceof Error ? e.message : zh ? "发起支付宝支付失败，请重试" : "Alipay checkout failed", "error")
        submitBtn.disabled = false
        submitBtn.textContent = originalText
      }
      return
    }

    const channel = liveChannels.find((c) => c.kind !== "manual")
    const pkg = livePackages.find((p) => Math.abs(Number(p.price) - selectedAmount) < 0.005)
    if (!channel || !pkg) {
      showNotice(zh ? "当前支付通道暂不可用，请稍后重试或使用兑换码。" : "Payment channel unavailable; please retry or use a voucher.")
      return
    }
    const originalText = submitBtn.textContent ?? ""
    submitBtn.disabled = true
    submitBtn.textContent = zh ? "正在跳转支付…" : "Redirecting…"
    try {
      const orderRes = await fetch("/portal/api/topup/orders", {
        method: "POST",
        credentials: "include",
        headers: authHeaders(true),
        body: JSON.stringify({ packageId: pkg.id, channelId: channel.id }),
      })
      if (!orderRes.ok) throw new Error(zh ? "创建充值订单失败" : "Failed to create order")
      const order = (await orderRes.json()) as { id: string }
      const payRes = await fetch(`/portal/api/topup/orders/${encodeURIComponent(order.id)}/pay`, { credentials: "include" })
      if (!payRes.ok) throw new Error(zh ? "获取支付链接失败" : "Failed to get payment URL")
      const pay = (await payRes.json()) as TopupPayDto
      submitTopupPayment(pay)
    } catch (e) {
      showNotice(e instanceof Error ? e.message : zh ? "发起支付失败，请重试" : "Checkout failed", "error")
      submitBtn.disabled = false
      submitBtn.textContent = originalText
    }
  })

  redeemForm?.addEventListener("submit", async (event) => {
    event.preventDefault()
    const code = String(new FormData(redeemForm).get("redeemCode") ?? "").trim()
    if (!code) return
    const redeemBtn = redeemForm.querySelector<HTMLButtonElement>("button[type='submit']")
    const prevText = redeemBtn?.textContent ?? ""
    if (redeemBtn) {
      redeemBtn.disabled = true
      redeemBtn.textContent = zh ? "兑换中…" : "Redeeming…"
    }
    try {
      if (isCnHost && (!walletChecked || !walletSignedIn)) await ensureWalletReady()
      if (isCnHost && (!walletSignedIn || !getHubToken())) {
        showNotice(zh ? "当前未登录账号，请先登录后再使用兑换码。" : "Please sign in first to redeem a voucher.", "error")
        return
      }
      const res = await fetch("/portal/api/redeem", {
        method: "POST",
        credentials: "include",
        headers: authHeaders(true),
        body: JSON.stringify({ code }),
      })
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: { message?: string } | string }
        const errMsg = typeof err.error === "string" ? err.error : err.error?.message
        throw new Error(errMsg || (zh ? "兑换码无效或已使用" : "Invalid or already redeemed voucher"))
      }
      redeemForm.reset()
      hideNotice()
      await ensureWalletReady()
      showToast(zh ? "兑换成功，永久余额已实时入账" : "Voucher redeemed, balance updated")
    } catch (e) {
      showNotice(e instanceof Error ? e.message : zh ? "兑换失败，请稍后重试" : "Redeem failed", "error")
    } finally {
      if (redeemBtn) redeemBtn.textContent = prevText
      syncUi()
    }
  })

  syncUi()
}
