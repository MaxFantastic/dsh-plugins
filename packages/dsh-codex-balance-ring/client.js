/**
 * Minimalist Codex-style balance ring plugin for DeepSeek Harness.
 * - Circular progress ring proportional to account balance (default 20 CNY = full ring, user-configurable)
 * - Outer ring stays neutral gray; center DeepSeek whale turns red during Beijing peak
 *   hours (Mon-Fri 09:00-12:00 & 14:00-18:00, excluding CN public holidays) and
 *   green during off-peak hours (weekday off-peak, weekends, CN public holidays)
 * - Click opens a clean Codex-style popover showing exact remaining balance and max cap editor
 */
window.__ModuleLoader__.load({
  id: 'dsh-codex-balance-ring',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useEffect, useRef, useState } = React
    const nativeSyncExternalStore = React.useSyncExternalStore

    function useSyncExternalStore(subscribe, getSnapshot) {
      if (nativeSyncExternalStore) return nativeSyncExternalStore(subscribe, getSnapshot)
      const [value, setValue] = useState(getSnapshot)
      useEffect(() => {
        const unsubscribe = subscribe(() => setValue(getSnapshot()))
        setValue(getSnapshot())
        return unsubscribe
      }, [])
      return value
    }

    const FALLBACK_USAGE_URL = 'https://platform.deepseek.com/usage'
    const POPOVER_ID = 'cbr-popover'
    const POPOVER_TITLE_ID = 'cbr-popover-title'
    const DEFAULT_MAX_BALANCE = 20
    const MAX_BALANCE_STORAGE_KEY = 'dsh-codex-balance-ring:max-balance'
    const MIN_MAX_BALANCE = 0.01
    const MAX_MAX_BALANCE = 1_000_000
    const REFRESH_OPEN_MS = 15_000
    const REFRESH_IDLE_MS = 30_000
    const TICK_MS = 5_000
    const STALE_MS = 8_000

    /* ---------------------------------------------------------------- *
     * Locale & Copy
     * ---------------------------------------------------------------- */

    const COPY = {
      zh: {
        entryTitle: '账户余额与峰谷状态',
        sourcePrefix: '额度来源：',
        sourceName: 'DeepSeek 余额',
        refresh: '刷新',
        currentBalance: '当前余额',
        toppedUp: '充值余额',
        granted: '赠送余额',
        pricingPeriod: '计费时段',
        peak: '峰值',
        offPeak: '谷值',
        editMaxBalance: '修改最大额度',
        maxBalancePlaceholder: '输入满圈金额',
        save: '保存',
        cancel: '取消',
        invalidMaxBalance: '请输入大于 0 的有效金额',
        manageUsage: '管理用量',
        signedOut: '尚未登录 DeepSeek 账号',
        loading: '读取余额中…',
        failed: '读取余额失败',
        retry: '重试',
        accountUnavailable: '账户服务不可用',
      },
      en: {
        entryTitle: 'Account balance & pricing window',
        sourcePrefix: 'Source: ',
        sourceName: 'DeepSeek Balance',
        refresh: 'Refresh',
        currentBalance: 'Remaining balance',
        toppedUp: 'Topped-up',
        granted: 'Granted',
        pricingPeriod: 'Pricing period',
        peak: 'Peak',
        offPeak: 'Off-peak',
        editMaxBalance: 'Set max balance',
        maxBalancePlaceholder: 'Full-ring amount',
        save: 'Save',
        cancel: 'Cancel',
        invalidMaxBalance: 'Enter a valid amount > 0',
        manageUsage: 'Manage usage',
        signedOut: 'Not signed in to DeepSeek',
        loading: 'Loading balance…',
        failed: 'Failed to load balance',
        retry: 'Retry',
        accountUnavailable: 'Account service unavailable',
      },
    }

    function activeLocale() {
      const snapshot = clientCtx?.locale?.getLocale?.()
      return typeof snapshot?.active === 'string' ? snapshot.active : ''
    }

    function isChinese() {
      return activeLocale().toLowerCase().startsWith('zh')
    }

    function copy() {
      return isChinese() ? COPY.zh : COPY.en
    }

    /* ---------------------------------------------------------------- *
     * Pricing Window & Ring Ratio
     * ---------------------------------------------------------------- */

    /**
     * Official Chinese public holidays (2027) per State Council notice.
     * Peak pricing does not apply on Chinese public holidays or weekends.
     */
    const CN_PUBLIC_HOLIDAYS = new Set([
      // 元旦 (Jan 1-3)
      '2027-01-01',
      '2027-01-02',
      '2027-01-03',
      // 春节 (Feb 5-13)
      '2027-02-05',
      '2027-02-06',
      '2027-02-07',
      '2027-02-08',
      '2027-02-09',
      '2027-02-10',
      '2027-02-11',
      '2027-02-12',
      '2027-02-13',
      // 清明节 (Apr 3-5)
      '2027-04-03',
      '2027-04-04',
      '2027-04-05',
      // 劳动节 (May 1-5)
      '2027-05-01',
      '2027-05-02',
      '2027-05-03',
      '2027-05-04',
      '2027-05-05',
      // 端午节 (Jun 9)
      '2027-06-09',
      // 中秋节 (Sep 15)
      '2027-09-15',
      // 国庆节 (Oct 1-7)
      '2027-10-01',
      '2027-10-02',
      '2027-10-03',
      '2027-10-04',
      '2027-10-05',
      '2027-10-06',
      '2027-10-07',
    ])

    function formatBeijingDateKey(bjDate) {
      const y = bjDate.getUTCFullYear()
      const m = String(bjDate.getUTCMonth() + 1).padStart(2, '0')
      const d = String(bjDate.getUTCDate()).padStart(2, '0')
      return `${y}-${m}-${d}`
    }

    /**
     * DeepSeek official peak/off-peak pricing in Beijing Time (UTC+8):
     * - Peak (red): Mon-Fri 09:00-12:00 & 14:00-18:00 (excluding CN public holidays)
     * - Off-peak (green, 50% off): all other times, weekends all day, CN public holidays all day
     */
    function getBeijingPricingPeriod(now = new Date()) {
      const bj = new Date(now.getTime() + 8 * 60 * 60 * 1000)
      const dateKey = formatBeijingDateKey(bj)
      const weekday = bj.getUTCDay()
      const minutes = bj.getUTCHours() * 60 + bj.getUTCMinutes()

      if (CN_PUBLIC_HOLIDAYS.has(dateKey)) {
        return {
          isPeak: false,
          labelZh: '谷值',
          labelEn: 'Off-peak',
          rangeZh: '节假日全天',
          rangeEn: 'Holiday',
          range: '节假日全天',
          color: '#22c55e',
        }
      }

      if (weekday === 0 || weekday === 6) {
        return {
          isPeak: false,
          labelZh: '谷值',
          labelEn: 'Off-peak',
          rangeZh: '周末全天',
          rangeEn: 'Weekend',
          range: '周末全天',
          color: '#22c55e',
        }
      }

      if (minutes >= 540 && minutes < 720) {
        return {
          isPeak: true,
          labelZh: '峰值',
          labelEn: 'Peak',
          rangeZh: '09:00–12:00',
          rangeEn: '09:00–12:00',
          range: '09:00–12:00',
          color: '#ef4444',
        }
      }

      if (minutes >= 840 && minutes < 1080) {
        return {
          isPeak: true,
          labelZh: '峰值',
          labelEn: 'Peak',
          rangeZh: '14:00–18:00',
          rangeEn: '14:00–18:00',
          range: '14:00–18:00',
          color: '#ef4444',
        }
      }

      if (minutes >= 720 && minutes < 840) {
        return {
          isPeak: false,
          labelZh: '谷值',
          labelEn: 'Off-peak',
          rangeZh: '12:00–14:00',
          rangeEn: '12:00–14:00',
          range: '12:00–14:00',
          color: '#22c55e',
        }
      }

      return {
        isPeak: false,
        labelZh: '谷值',
        labelEn: 'Off-peak',
        rangeZh: '18:00–09:00',
        rangeEn: '18:00–09:00',
        range: '18:00–09:00',
        color: '#22c55e',
      }
    }

    function parseMaxBalance(raw) {
      if (raw === null || raw === undefined) return null
      const text = String(raw).trim()
      if (!text) return null
      const n = Number(text)
      if (!Number.isFinite(n) || n < MIN_MAX_BALANCE || n > MAX_MAX_BALANCE) return null
      return Math.round(n * 100) / 100
    }

    function loadMaxBalance() {
      try {
        const stored = window.localStorage.getItem(MAX_BALANCE_STORAGE_KEY)
        return parseMaxBalance(stored) ?? DEFAULT_MAX_BALANCE
      } catch {
        return DEFAULT_MAX_BALANCE
      }
    }

    function saveMaxBalance(val) {
      try {
        window.localStorage.setItem(MAX_BALANCE_STORAGE_KEY, String(val))
      } catch {
        /* ignore storage quota or privacy restrictions */
      }
    }

    function formatCapAmount(amount, currency) {
      const symbol = currency === 'USD' ? '$' : '¥'
      const cap = parseMaxBalance(amount) ?? DEFAULT_MAX_BALANCE
      const numStr = Number.isInteger(cap) ? String(cap) : String(Number(cap.toFixed(2)))
      return `${symbol}${numStr}`
    }

    function computeRingRatio(totalBalance, maxBalance = DEFAULT_MAX_BALANCE) {
      const cap = parseMaxBalance(maxBalance) ?? DEFAULT_MAX_BALANCE
      if (!Number.isFinite(totalBalance) || totalBalance <= 0) return 0
      if (totalBalance >= cap) return 1
      return Math.max(0.04, Math.min(1, totalBalance / cap))
    }

    /* ---------------------------------------------------------------- *
     * Wallet Normalization & Formatting
     * ---------------------------------------------------------------- */

    function walletNumber(wallet) {
      const parsed = Number(wallet?.balance)
      return Number.isFinite(parsed) ? parsed : null
    }

    function pickCurrency(wallets, bonusWallets) {
      const all = [...(wallets || []), ...(bonusWallets || [])]
      if (all.some((w) => w?.currency === 'CNY' && walletNumber(w) !== null)) return 'CNY'
      const firstValid = all.find((w) => walletNumber(w) !== null)
      return firstValid?.currency === 'USD' ? 'USD' : 'CNY'
    }

    function sumCurrency(list, currency) {
      if (!Array.isArray(list) || list.length === 0) return 0
      return list.reduce((sum, w) => {
        const cur = w?.currency === 'USD' ? 'USD' : 'CNY'
        if (cur !== currency) return sum
        const val = walletNumber(w)
        return val !== null ? sum + val : sum
      }, 0)
    }

    function summarizeBalance(account) {
      if (!account || !account.signedIn) return null
      const wallets = account.wallets || []
      const bonusWallets = account.bonusWallets || []
      if (wallets.length === 0 && bonusWallets.length === 0) {
        return { currency: 'CNY', toppedUp: 0, granted: 0, total: 0 }
      }
      const currency = pickCurrency(wallets, bonusWallets)
      const toppedUp = sumCurrency(wallets, currency)
      const granted = sumCurrency(bonusWallets, currency)
      return {
        currency,
        toppedUp,
        granted,
        total: toppedUp + granted,
      }
    }

    function fmtMoney(amount, currency) {
      if (!Number.isFinite(amount)) return '—'
      const symbol = currency === 'USD' ? '$' : '¥'
      try {
        return new Intl.NumberFormat(isChinese() ? 'zh-CN' : 'en-US', {
          style: 'currency',
          currency: currency === 'USD' ? 'USD' : 'CNY',
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }).format(amount)
      } catch {
        return `${symbol}${amount.toFixed(2)}`
      }
    }

    /* ---------------------------------------------------------------- *
     * Store & Remote Fetch
     * ---------------------------------------------------------------- */

    let clientCtx = null
    let inflight = null
    let timer = null

    let state = {
      open: false,
      anchor: null,
      entryEl: null,
      status: 'idle',
      error: null,
      account: null,
      updatedAt: 0,
      period: getBeijingPricingPeriod(),
      maxBalance: loadMaxBalance(),
    }

    const listeners = new Set()

    function setState(patch) {
      state = { ...state, ...patch }
      for (const listener of [...listeners]) listener()
    }

    function subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    }

    const getState = () => state
    const useSnapshot = () => useSyncExternalStore(subscribe, getState)

    function clientVersion() {
      try {
        const env = typeof process !== 'undefined' ? process : undefined
        if (env && typeof env.DSH_CLIENT_VERSION === 'string' && env.DSH_CLIENT_VERSION) {
          return env.DSH_CLIENT_VERSION
        }
      } catch {
        /* ignore */
      }
      const boot = globalThis.__DSH_BOOT__
      return boot?.clientVersion || boot?.version || 'web'
    }

    function clientMetadata() {
      return {
        version: clientVersion(),
        locale: activeLocale() || 'zh_CN',
        timezoneOffsetSeconds: -new Date().getTimezoneOffset() * 60,
      }
    }

    async function fetchAccount(ctx) {
      const remote = ctx?.get?.('remote')
      const account = remote?.account
      if (!account) throw new Error(copy().accountUnavailable)

      const meta = clientMetadata()
      const view = await account.getState()
      const snapshot = view && view.ok ? view.value : null
      const signedIn = snapshot?.status === 'credential-stored'
      const result = {
        signedIn,
        usageUrl: snapshot?.links?.usageUrl || null,
        topUpUrl: snapshot?.links?.topUpUrl || null,
        wallets: [],
        bonusWallets: [],
      }
      if (!signedIn) return result

      const balance = await account.getBalance(meta)
      if (balance && balance.ok && balance.value && balance.value.status === 'ready') {
        result.wallets = balance.value.value || []
        result.bonusWallets = balance.value.bonusWallets || []
      }
      return result
    }

    function load(ctx, options = {}) {
      if (inflight) return inflight
      const fresh = state.status === 'ready' && Date.now() - state.updatedAt < STALE_MS
      if (!options.force && fresh) return Promise.resolve()

      inflight = (async () => {
        if (state.status !== 'ready') setState({ status: 'loading', error: null })
        try {
          const account = await fetchAccount(ctx)
          setState({
            status: 'ready',
            error: null,
            account,
            updatedAt: Date.now(),
            period: getBeijingPricingPeriod(),
          })
        } catch (err) {
          setState({
            status: state.account ? 'ready' : 'error',
            error: String(err?.message || err || copy().failed),
            period: getBeijingPricingPeriod(),
          })
        } finally {
          inflight = null
        }
      })()
      return inflight
    }

    function openUsagePage(usageUrl) {
      const target = usageUrl || FALLBACK_USAGE_URL
      window.open(target, '_blank', 'noopener,noreferrer')
      setState({ open: false })
    }

    /* ---------------------------------------------------------------- *
     * Styles
     * ---------------------------------------------------------------- */

    const CSS = `
.cbr-trigger{flex:none;display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;padding:0;margin-top:4px;border:0;border-radius:10px;background:transparent;color:var(--dsw-alias-label-primary);cursor:pointer;transition:background-color .14s ease,transform .12s ease}
.cbr-trigger:hover,.cbr-trigger[aria-expanded="true"]{background:var(--dsw-alias-bg-skeleton)}
.cbr-trigger:active{transform:scale(.95)}
.cbr-trigger:focus-visible,.cbr-iconbtn:focus-visible,.cbr-linkbtn:focus-visible,.cbr-retry:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.cbr-scrim{position:fixed;inset:0;z-index:998;background:transparent}
.cbr-popover{position:fixed;z-index:999;box-sizing:border-box;width:256px;max-width:calc(100vw - 24px);border-radius:12px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);box-shadow:0 8px 24px rgba(15,23,42,.09),0 1px 3px rgba(15,23,42,.05);color:var(--dsw-alias-label-primary);font:inherit;overflow:hidden;transform-origin:left bottom;animation:cbr-in .14s cubic-bezier(.2,.9,.3,1)}
.cbr-popover:focus{outline:none}
@keyframes cbr-in{from{opacity:0;transform:translateY(4px) scale(.97)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion: reduce){.cbr-popover{animation:none}}
.cbr-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 12px 2px 14px}
.cbr-head__title{font-size:12px;font-weight:500;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cbr-iconbtn{flex:none;display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;padding:0;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary);opacity:.6;cursor:pointer;transition:background-color .12s ease,color .12s ease,opacity .12s ease}
.cbr-iconbtn:hover{background:var(--dsw-alias-bg-skeleton);color:var(--dsw-alias-label-primary);opacity:1}
.cbr-iconbtn[data-busy="true"]{opacity:1;cursor:progress}
.cbr-iconbtn[data-busy="true"] svg{animation:cbr-spin .85s linear infinite}
@keyframes cbr-spin{to{transform:rotate(360deg)}}
.cbr-hero{padding:4px 14px 14px}
.cbr-hero__amount{display:flex;align-items:baseline;gap:3px;color:var(--dsw-alias-label-primary)}
.cbr-hero__currency{font-size:18px;font-weight:600;color:var(--dsw-alias-label-secondary);line-height:1}
.cbr-hero__value{font-size:30px;font-weight:700;letter-spacing:-.025em;line-height:1.1;font-variant-numeric:tabular-nums}
.cbr-meter{display:flex;align-items:center;gap:8px;margin-top:10px}
.cbr-meter__track{flex:1;height:4px;border-radius:999px;background:var(--dsw-alias-bg-skeleton);overflow:hidden}
.cbr-meter__fill{height:100%;border-radius:999px;background:var(--dsw-alias-brand-primary);transition:width .28s ease}
.cbr-meter__hint{flex:none;font-size:11.5px;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-secondary)}
.cbr-sub{margin-top:6px;font-size:11.5px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}
.cbr-divider{height:1px;background:var(--dsw-alias-border-l1);margin:0 14px;opacity:.7}
.cbr-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;font-size:12.5px;line-height:1.35}
.cbr-row__label{color:var(--dsw-alias-label-secondary);font-weight:500;white-space:nowrap}
.cbr-pill{display:inline-flex;align-items:center;gap:5px;padding:2px 8px;border-radius:999px;font-size:11.5px;font-weight:500;font-variant-numeric:tabular-nums;white-space:nowrap}
.cbr-pill[data-peak="true"]{background:rgba(239,68,68,.1);color:#dc2626}
.cbr-pill[data-peak="false"]{background:rgba(34,197,94,.12);color:#16a34a}
.cbr-dot{width:6px;height:6px;border-radius:50%;flex:none}
.cbr-foot{padding:6px 8px}
.cbr-linkbtn{display:flex;align-items:center;justify-content:space-between;width:100%;box-sizing:border-box;padding:7px 8px;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;font-weight:500;text-align:left;cursor:pointer;text-decoration:none;transition:background-color .12s ease}
.cbr-linkbtn:hover{background:var(--dsw-alias-bg-skeleton)}
.cbr-linkbtn__meta{font-size:12px;font-weight:500;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-secondary)}
.cbr-linkbtn__arrow{color:var(--dsw-alias-label-secondary);opacity:.75;transition:transform .12s ease,opacity .12s ease}
.cbr-linkbtn:hover .cbr-linkbtn__arrow{opacity:1;transform:translate(1px,-1px)}
.cbr-edit{padding:6px 8px 4px}
.cbr-edit__row{display:flex;align-items:center;gap:6px;padding:0 9px;height:32px;border-radius:8px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base);transition:border-color .12s ease}
.cbr-edit__row:focus-within{border-color:var(--dsw-alias-brand-primary)}
.cbr-edit__prefix{font-size:12.5px;font-weight:600;color:var(--dsw-alias-label-secondary);flex:none}
.cbr-edit__input{width:100%;min-width:0;border:0;outline:none;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;font-variant-numeric:tabular-nums}
.cbr-edit__input::-webkit-outer-spin-button,.cbr-edit__input::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}
.cbr-edit__err{margin-top:5px;font-size:11.5px;color:#dc2626;line-height:1.35}
.cbr-edit__actions{display:flex;align-items:center;justify-content:flex-end;gap:6px;margin-top:7px}
.cbr-edit__btn{padding:4px 10px;border-radius:6px;border:1px solid var(--dsw-alias-border-l2);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;font-weight:500;cursor:pointer;transition:background-color .12s ease,opacity .12s ease}
.cbr-edit__btn:hover{background:var(--dsw-alias-bg-skeleton)}
.cbr-edit__btn--primary{border-color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-brand-primary);color:#fff}
.cbr-edit__btn--primary:hover{opacity:.92;background:var(--dsw-alias-brand-primary)}
.cbr-note{padding:6px 0;font-size:12.5px;color:var(--dsw-alias-label-secondary);line-height:1.45;display:flex;align-items:center;justify-content:space-between;gap:8px}
.cbr-retry{flex:none;padding:2px 8px;border:1px solid var(--dsw-alias-border-l2);border-radius:6px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:11.5px;cursor:pointer}
.cbr-retry:hover{border-color:var(--dsw-alias-brand-primary)}
`

    function installStyles() {
      const existing = document.getElementById('dsh-codex-balance-ring-style')
      if (existing) return () => {}
      const style = document.createElement('style')
      style.id = 'dsh-codex-balance-ring-style'
      style.textContent = CSS
      document.head.appendChild(style)
      return () => style.remove()
    }

    /* ---------------------------------------------------------------- *
     * SVG Icons
     * ---------------------------------------------------------------- */

    const DEEPSEEK_WHALE_PATH =
      'M23.748 4.482c-.254-.124-.364.113-.512.234-.051.039-.094.09-.137.136-.372.397-.806.657-1.373.626-.829-.046-1.537.214-2.163.848-.133-.782-.575-1.248-1.247-1.548-.352-.156-.708-.311-.955-.65-.172-.241-.219-.51-.305-.774-.055-.16-.11-.323-.293-.35-.2-.031-.278.136-.356.276-.313.572-.434 1.202-.422 1.84.027 1.436.633 2.58 1.838 3.393.137.093.172.187.129.323-.082.28-.18.552-.266.833-.055.179-.137.217-.329.14a5.526 5.526 0 01-1.736-1.18c-.857-.828-1.631-1.742-2.597-2.458a11.365 11.365 0 00-.689-.471c-.985-.957.13-1.743.388-1.836.27-.098.093-.432-.779-.428-.872.004-1.67.295-2.687.684a3.055 3.055 0 01-.465.137 9.597 9.597 0 00-2.883-.102c-1.885.21-3.39 1.102-4.497 2.623C.082 8.606-.231 10.684.152 12.85c.403 2.284 1.569 4.175 3.36 5.653 1.858 1.533 3.997 2.284 6.438 2.14 1.482-.085 3.133-.284 4.994-1.86.47.234.962.327 1.78.397.63.059 1.236-.03 1.705-.128.735-.156.684-.837.419-.961-2.155-1.004-1.682-.595-2.113-.926 1.096-1.296 2.746-2.642 3.392-7.003.05-.347.007-.565 0-.845-.004-.17.035-.237.23-.256a4.173 4.173 0 001.545-.475c1.396-.763 1.96-2.015 2.093-3.517.02-.23-.004-.467-.247-.588zM11.581 18c-2.089-1.642-3.102-2.183-3.52-2.16-.392.024-.321.471-.235.763.09.288.207.486.371.739.114.167.192.416-.113.603-.673.416-1.842-.14-1.897-.167-1.361-.802-2.5-1.86-3.301-3.307-.774-1.393-1.224-2.887-1.298-4.482-.02-.386.093-.522.477-.592a4.696 4.696 0 011.529-.039c2.132.312 3.946 1.265 5.468 2.774.868.86 1.525 1.887 2.202 2.891.72 1.066 1.494 2.082 2.48 2.914.348.292.625.514.891.677-.802.09-2.14.11-3.054-.614zm1-6.44a.306.306 0 01.415-.287.302.302 0 01.2.288.306.306 0 01-.31.307.303.303 0 01-.304-.308zm3.11 1.596c-.2.081-.399.151-.59.16a1.245 1.245 0 01-.798-.254c-.274-.23-.47-.358-.552-.758a1.73 1.73 0 01.016-.588c.07-.327-.008-.537-.239-.727-.187-.156-.426-.199-.688-.199a.559.559 0 01-.254-.078c-.11-.054-.2-.19-.114-.358.028-.054.16-.186.192-.21.356-.202.767-.136 1.146.016.352.144.618.408 1.001.782.391.451.462.576.685.914.176.265.336.537.445.848.067.195-.019.354-.25.452z'

    function RingGlyph({ ratio, color, empty }) {
      const r = 11.5
      const c = 2 * Math.PI * r
      const clamped = empty ? 0 : Math.max(0, Math.min(1, ratio))
      const arcLen = c * clamped
      return h(
        'svg',
        {
          width: 28,
          height: 28,
          viewBox: '0 0 28 28',
          fill: 'none',
          'aria-hidden': true,
          focusable: false,
        },
        h('circle', {
          cx: 14,
          cy: 14,
          r,
          stroke: 'currentColor',
          strokeOpacity: 0.18,
          strokeWidth: 2.3,
        }),
        clamped > 0
          ? h('circle', {
              cx: 14,
              cy: 14,
              r,
              stroke: 'currentColor',
              strokeOpacity: 0.8,
              strokeWidth: 2.3,
              strokeLinecap: clamped >= 0.999 ? 'butt' : 'round',
              strokeDasharray: `${arcLen.toFixed(2)} ${c.toFixed(2)}`,
              strokeDashoffset: '0',
              transform: 'rotate(-90 14 14)',
              style: { transition: 'stroke-dasharray .28s ease' },
            })
          : null,
        h('path', {
          d: DEEPSEEK_WHALE_PATH,
          fill: color,
          fillRule: 'evenodd',
          clipRule: 'evenodd',
          shapeRendering: 'geometricPrecision',
          transform: 'translate(7.1 7.2) scale(0.575)',
          style: { transition: 'fill .2s ease' },
        }),
      )
    }

    function RefreshIcon() {
      return h(
        'svg',
        {
          width: 13,
          height: 13,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.8,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
        },
        h('path', { d: 'M20 11.5a8 8 0 1 0-2.3 5.7' }),
        h('path', { d: 'M20 5.5v6h-6' }),
      )
    }

    function ArrowUpRightIcon() {
      return h(
        'svg',
        {
          width: 13,
          height: 13,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.8,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          className: 'cbr-linkbtn__arrow',
          'aria-hidden': true,
        },
        h('path', { d: 'M7 17L17 7' }),
        h('path', { d: 'M9 7h8v8' }),
      )
    }

    /* ---------------------------------------------------------------- *
     * Trigger & Popover
     * ---------------------------------------------------------------- */

    function FooterAction() {
      const snapshot = useSnapshot()
      const t = copy()
      const summary = summarizeBalance(snapshot.account)
      const signedOut = snapshot.account?.signedIn === false
      const empty = !summary || summary.total <= 0
      const ratio = summary ? computeRingRatio(summary.total, snapshot.maxBalance) : 0.72
      const period = snapshot.period
      const periodName = isChinese() ? period.labelZh : period.labelEn
      const periodRange = isChinese() ? period.rangeZh : period.rangeEn

      const tooltip = [
        summary ? `${t.currentBalance}: ${fmtMoney(summary.total, summary.currency)}` : signedOut ? t.signedOut : t.entryTitle,
        `${periodName} (${periodRange})`,
      ].join(' · ')

      function onClick(event) {
        const rect = event.currentTarget.getBoundingClientRect()
        const next = !state.open
        setState({
          open: next,
          entryEl: next ? event.currentTarget : state.entryEl,
          anchor: next
            ? { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom }
            : state.anchor,
          period: getBeijingPricingPeriod(),
        })
        if (next) load(clientCtx, { force: Date.now() - state.updatedAt > STALE_MS })
      }

      return h(
        'button',
        {
          type: 'button',
          className: 'cbr-trigger',
          title: tooltip,
          'aria-label': tooltip,
          'aria-haspopup': 'dialog',
          'aria-controls': POPOVER_ID,
          'aria-expanded': snapshot.open ? 'true' : 'false',
          onClick,
        },
        h(RingGlyph, { ratio, color: period.color, empty }),
      )
    }

    function computePopoverStyle(anchor) {
      const vw = window.innerWidth || 1280
      const vh = window.innerHeight || 800
      const width = Math.min(256, vw - 24)
      if (!anchor) {
        return { left: '16px', bottom: '56px', width: `${width}px` }
      }
      const left = Math.max(12, Math.min(anchor.right + 8, vw - width - 12))
      const bottom = Math.max(12, vh - anchor.bottom)
      return { left: `${Math.round(left)}px`, bottom: `${Math.round(bottom)}px`, width: `${width}px` }
    }

    function splitBalanceParts(amount, currency) {
      const symbol = currency === 'USD' ? '$' : '¥'
      const text = Number.isFinite(amount) ? amount.toFixed(2) : '—'
      return { symbol, text }
    }

    function Popover() {
      const snapshot = useSnapshot()
      const t = copy()
      const [, forceViewport] = useState(0)
      const [editingMax, setEditingMax] = useState(false)
      const [draftMax, setDraftMax] = useState('')
      const [draftErr, setDraftErr] = useState(null)
      const inputRef = useRef(null)

      useEffect(() => {
        if (!snapshot.open) {
          setEditingMax(false)
          setDraftErr(null)
          return undefined
        }
        const onKey = (event) => {
          if (event.defaultPrevented || event.key !== 'Escape') return
          event.preventDefault()
          if (editingMax) {
            setEditingMax(false)
            setDraftErr(null)
            return
          }
          setState({ open: false })
          state.entryEl?.focus?.()
        }
        const onResize = () => forceViewport((v) => v + 1)
        window.addEventListener('keydown', onKey)
        window.addEventListener('resize', onResize)
        return () => {
          window.removeEventListener('keydown', onKey)
          window.removeEventListener('resize', onResize)
        }
      }, [snapshot.open, editingMax])

      useEffect(() => {
        if (editingMax && inputRef.current) {
          inputRef.current.focus()
          inputRef.current.select()
        }
      }, [editingMax])

      if (!snapshot.open) return null

      const account = snapshot.account
      const summary = summarizeBalance(account)
      const period = snapshot.period
      const periodName = isChinese() ? period.labelZh : period.labelEn
      const periodRange = isChinese() ? period.rangeZh : period.rangeEn
      const busy = snapshot.status === 'loading' || Boolean(inflight)
      const style = computePopoverStyle(snapshot.anchor)
      const parts = summary ? splitBalanceParts(summary.total, summary.currency) : null
      const currency = summary?.currency || 'CNY'
      const meterPct = summary ? Math.round(computeRingRatio(summary.total, snapshot.maxBalance) * 100) : 0

      function startEditMax() {
        setDraftMax(String(snapshot.maxBalance))
        setDraftErr(null)
        setEditingMax(true)
      }

      function submitEditMax(event) {
        event.preventDefault()
        const parsed = parseMaxBalance(draftMax)
        if (parsed === null) {
          setDraftErr(t.invalidMaxBalance)
          return
        }
        saveMaxBalance(parsed)
        setState({ maxBalance: parsed })
        setDraftErr(null)
        setEditingMax(false)
      }

      return h(
        React.Fragment,
        null,
        h('div', {
          className: 'cbr-scrim',
          onClick: () => setState({ open: false }),
        }),
        h(
          'div',
          {
            id: POPOVER_ID,
            className: 'cbr-popover',
            style,
            role: 'dialog',
            'aria-labelledby': POPOVER_TITLE_ID,
          },
          h(
            'div',
            { className: 'cbr-head' },
            h('span', { id: POPOVER_TITLE_ID, className: 'cbr-head__title' }, t.sourceName),
            h(
              'button',
              {
                type: 'button',
                className: 'cbr-iconbtn',
                title: t.refresh,
                'aria-label': t.refresh,
                'data-busy': busy ? 'true' : 'false',
                onClick: () => load(clientCtx, { force: true }),
              },
              h(RefreshIcon),
            ),
          ),
          h(
            'div',
            { className: 'cbr-hero' },
            summary
              ? h(
                  React.Fragment,
                  null,
                  h(
                    'div',
                    { className: 'cbr-hero__amount' },
                    h('span', { className: 'cbr-hero__currency' }, parts.symbol),
                    h('span', { className: 'cbr-hero__value' }, parts.text),
                  ),
                  h(
                    'div',
                    { className: 'cbr-meter' },
                    h(
                      'div',
                      { className: 'cbr-meter__track' },
                      h('div', { className: 'cbr-meter__fill', style: { width: `${meterPct}%` } }),
                    ),
                    h('span', { className: 'cbr-meter__hint' }, `${meterPct}%`),
                  ),
                  summary.granted > 0
                    ? h(
                        'div',
                        { className: 'cbr-sub' },
                        `${t.toppedUp} ${fmtMoney(summary.toppedUp, summary.currency)} · ${t.granted} ${fmtMoney(summary.granted, summary.currency)}`,
                      )
                    : null,
                )
              : account?.signedIn === false
                ? h('div', { className: 'cbr-note' }, t.signedOut)
                : snapshot.error
                  ? h(
                      'div',
                      { className: 'cbr-note' },
                      h('span', null, t.failed),
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'cbr-retry',
                          onClick: () => load(clientCtx, { force: true }),
                        },
                        t.retry,
                      ),
                    )
                  : h('div', { className: 'cbr-note' }, t.loading),
          ),
          h('div', { className: 'cbr-divider' }),
          h(
            'div',
            { className: 'cbr-row' },
            h('span', { className: 'cbr-row__label' }, t.pricingPeriod),
            h(
              'span',
              { className: 'cbr-pill', 'data-peak': period.isPeak ? 'true' : 'false' },
              h('span', { className: 'cbr-dot', style: { background: period.color } }),
              h('span', null, `${periodName} · ${periodRange}`),
            ),
          ),
          h('div', { className: 'cbr-divider' }),
          h(
            'div',
            { className: 'cbr-foot' },
            editingMax
              ? h(
                  'form',
                  { className: 'cbr-edit', onSubmit: submitEditMax },
                  h(
                    'div',
                    { className: 'cbr-edit__row' },
                    h('span', { className: 'cbr-edit__prefix' }, currency === 'USD' ? '$' : '¥'),
                    h('input', {
                      ref: inputRef,
                      type: 'number',
                      step: 'any',
                      min: MIN_MAX_BALANCE,
                      max: MAX_MAX_BALANCE,
                      className: 'cbr-edit__input',
                      value: draftMax,
                      placeholder: t.maxBalancePlaceholder,
                      'aria-label': t.editMaxBalance,
                      onChange: (e) => {
                        setDraftMax(e.target.value)
                        if (draftErr) setDraftErr(null)
                      },
                    }),
                  ),
                  draftErr ? h('div', { className: 'cbr-edit__err' }, draftErr) : null,
                  h(
                    'div',
                    { className: 'cbr-edit__actions' },
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'cbr-edit__btn',
                        onClick: () => {
                          setEditingMax(false)
                          setDraftErr(null)
                        },
                      },
                      t.cancel,
                    ),
                    h(
                      'button',
                      {
                        type: 'submit',
                        className: 'cbr-edit__btn cbr-edit__btn--primary',
                      },
                      t.save,
                    ),
                  ),
                )
              : h(
                  'button',
                  {
                    type: 'button',
                    className: 'cbr-linkbtn',
                    onClick: startEditMax,
                  },
                  h('span', null, t.editMaxBalance),
                  h('span', { className: 'cbr-linkbtn__meta' }, formatCapAmount(snapshot.maxBalance, currency)),
                ),
            h(
              'button',
              {
                type: 'button',
                className: 'cbr-linkbtn',
                onClick: () => openUsagePage(account?.usageUrl),
              },
              h('span', null, t.manageUsage),
              h(ArrowUpRightIcon),
            ),
          ),
        ),
      )
    }

    /* ---------------------------------------------------------------- *
     * Plugin Entry
     * ---------------------------------------------------------------- */

    return {
      inject: ['slots', 'locale', 'remote', 'remote.account'],

      apply(ctx) {
        clientCtx = ctx
        ctx.effect(installStyles)

        ctx.effect(() => {
          if (typeof ctx.on !== 'function') return () => {}
          const dispose = ctx.on('locale/change', () => setState({}))
          return () => dispose()
        })

        ctx.slots.inject('sidebar.footer.action', () =>
          ctx.slots.register(
            {
              name: 'sidebar.footer.action',
              id: 'codex-balance-ring',
              order: 40,
              label: () => copy().entryTitle,
            },
            FooterAction,
          ),
        )

        ctx.slots.inject('shell.overlay', () =>
          ctx.slots.register(
            {
              name: 'shell.overlay',
              id: 'codex-balance-ring-popover',
              order: 40,
            },
            Popover,
          ),
        )

        ctx.effect(() => {
          const warm = setTimeout(() => load(ctx).catch(() => {}), 1_200)

          timer = setInterval(() => {
            const nextPeriod = getBeijingPricingPeriod()
            if (nextPeriod.isPeak !== state.period.isPeak || nextPeriod.rangeZh !== state.period.rangeZh) {
              setState({ period: nextPeriod })
            }
            const interval = state.open ? REFRESH_OPEN_MS : REFRESH_IDLE_MS
            if (Date.now() - state.updatedAt >= interval) {
              load(ctx).catch(() => {})
            }
          }, TICK_MS)

          const wake = () => {
            if (document.visibilityState === 'hidden') return
            setState({ period: getBeijingPricingPeriod() })
            if (Date.now() - state.updatedAt >= 2_000) {
              load(ctx, { force: true }).catch(() => {})
            }
          }
          window.addEventListener('focus', wake)
          document.addEventListener('visibilitychange', wake)

          return () => {
            clearTimeout(warm)
            if (timer) clearInterval(timer)
            timer = null
            window.removeEventListener('focus', wake)
            document.removeEventListener('visibilitychange', wake)
          }
        })
      },
    }
  },
})
