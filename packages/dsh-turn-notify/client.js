/**
 * Browser client plugin for dsh-turn-notify:
 * - Background monitor subscribing to `ctx.uiSession.sessionStatus` & `api-session/error`
 * - `settings.section.icon`: crisp monochrome bell with broadcast waves
 * - `settings.section`: Notification permissions, test chime/notification trigger, focus/cooldown settings
 */
window.__ModuleLoader__.load({
  id: 'dsh-turn-notify',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useEffect, useMemo, useState } = React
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

    const SETTINGS_NS = 'turn-notify'
    const SOUND_STYLES = ['chime', 'glass', 'pulse']

    const DEFAULTS = {
      enabled: true,
      onlyWhenUnfocused: true,
      minDurationSec: 15,
      notifyOnComplete: true,
      notifyOnError: true,
      notifyOnApproval: true,
      soundEnabled: true,
      soundStyle: 'chime',
      soundVolume: 45,
      cooldownSec: 5,
    }

    const COPY = {
      zh: {
        tabLabel: '完成提醒',
        title: 'Turn Notify 完成与审批提醒',
        subtitle: '在后台长回合完成、任务报错或需要你审批/回答提问时，发送桌面系统通知并播放轻量合成提示音。',
        refresh: '刷新',
        refreshing: '刷新中…',
        loadError: '读取失败',
        retry: '重试',
        readonly: '当前 profile 配置不可写（只读模式）。',
        permTitle: '桌面通知与预览',
        permGranted: '系统通知权限已授予',
        permDefault: '尚未授权桌面通知权限',
        permDenied: '桌面通知权限已被系统/浏览器拦截，请在系统通知设置中允许 DeepSeek Harness。',
        permUnsupported: '当前运行环境不支持浏览器 Notification API（仍可播放声音提醒）。',
        requestPermBtn: '请求通知权限',
        testNotifyBtn: '发送测试提醒与声音',
        testSent: '已触发测试通知与提示音',
        triggersTitle: '触发条件与防打扰',
        masterLabel: '启用后台完成与审批提醒',
        masterDesc: '仅订阅会话运行状态与审批流事件，不注入提示词，也不阻塞模型输出。',
        unfocusedLabel: '仅在窗口处于后台 / 失焦时通知',
        unfocusedDesc: '当你正在盯着 DeepSeek Harness 前台操作时保持完全安静。',
        completeLabel: '长回合完成提醒',
        completeDesc: '后台运行达到阈值时长后完成，通知你回来验收结果。',
        approvalLabel: '等待审批 / 提问即时提醒（推荐）',
        approvalDesc: '无论回合耗时多短，只要弹出工具审批或交互提问就立刻提醒。',
        errorLabel: '会话报错提醒',
        errorDesc: '后台会话发生异常中断或错误时立即提示。',
        minDurationLabel: '长回合最短耗时门槛（秒）',
        cooldownLabel: '全局提醒冷却防刷屏（秒）',
        soundTitle: '提示音与音量',
        soundLabel: '播放温和 Web Audio 合成提示音',
        soundDesc: '纯浏览器内置音频合成，零外部音频文件依赖。',
        soundStyleLabel: '提示音风格（点击即时试听）',
        stylechime: '风铃 Chime',
        styleglass: '清脆 Glass',
        stylepulse: '柔脉冲 Pulse',
        volumeLabel: '提示音音量',
        reset: '撤销改动',
        save: '保存配置',
        saving: '保存中…',
        saved: '已保存并即时生效',
        saveFailed: '保存失败',
        notifCompleteTitle: '回合已完成',
        notifCompleteBody: (title, dur) => `${title} 已完成（耗时 ${dur}）`,
        notifApprovalTitle: '需要你的审批确认',
        notifApprovalBody: (title) => `${title} 正在等待你确认操作`,
        notifQuestionTitle: '等待你的回答',
        notifQuestionBody: (title) => `${title} 提出了问题，等待你的回复`,
        notifErrorTitle: '会话发生错误',
        notifErrorBody: (title, err) => `${title}: ${err || '运行出错'}`,
        testNotifTitle: 'Turn Notify 测试提醒',
        testNotifBody: '当后台回合完成或等待审批时，你将收到类似通知。',
        defaultSession: 'DeepSeek 会话',
      },
      en: {
        tabLabel: 'Turn Notify',
        title: 'Turn Notify & Completion Alerts',
        subtitle: 'Send desktop notifications and soft synthesized Web Audio chimes when background turns finish, error, or pause for approval.',
        refresh: 'Refresh',
        refreshing: 'Refreshing…',
        loadError: 'Failed to load',
        retry: 'Retry',
        readonly: 'This profile is currently read-only.',
        permTitle: 'Desktop Notification & Preview',
        permGranted: 'Desktop notifications granted',
        permDefault: 'Notification permission not requested yet',
        permDenied: 'Notifications blocked by browser/OS — allow DeepSeek Harness in OS notification settings.',
        permUnsupported: 'Web Notification API is unavailable here (audio chimes still work).',
        requestPermBtn: 'Enable Notifications',
        testNotifyBtn: 'Send Test Alert & Chime',
        testSent: 'Dispatched test alert & audio chime',
        triggersTitle: 'Triggers & Quiet Controls',
        masterLabel: 'Enable background turn & approval alerts',
        masterDesc: 'Purely observes session status and error events; zero prompt overhead or runtime interference.',
        unfocusedLabel: 'Only notify when window is unfocused',
        unfocusedDesc: 'Stays completely silent while you are actively looking at DeepSeek Harness.',
        completeLabel: 'Notify on long-turn completion',
        completeDesc: 'Fires after a background turn runs at least the duration threshold below.',
        approvalLabel: 'Instant alert on pending approval / question',
        approvalDesc: 'Notifies immediately whenever an agent waits for approval or user input, regardless of turn length.',
        errorLabel: 'Notify on session error',
        errorDesc: 'Alerts if a background session terminates with an error.',
        minDurationLabel: 'Minimum turn duration (sec)',
        cooldownLabel: 'Global cooldown throttle (sec)',
        soundTitle: 'Sound & Volume',
        soundLabel: 'Play synthesized Web Audio chime',
        soundDesc: 'Zero external audio assets — gentle envelope synthesized on demand.',
        soundStyleLabel: 'Tone style (click to preview)',
        stylechime: 'Chime',
        styleglass: 'Glass',
        stylepulse: 'Pulse',
        volumeLabel: 'Chime volume',
        reset: 'Reset',
        save: 'Save Settings',
        saving: 'Saving…',
        saved: 'Saved & applied live',
        saveFailed: 'Save failed',
        notifCompleteTitle: 'Turn Completed',
        notifCompleteBody: (title, dur) => `${title} finished in ${dur}`,
        notifApprovalTitle: 'Approval Needed',
        notifApprovalBody: (title) => `${title} is waiting for your confirmation`,
        notifQuestionTitle: 'Input Requested',
        notifQuestionBody: (title) => `${title} paused to ask you a question`,
        notifErrorTitle: 'Session Error',
        notifErrorBody: (title, err) => `${title}: ${err || 'Run failed'}`,
        testNotifTitle: 'Turn Notify Test Alert',
        testNotifBody: 'Background turn completions and pending approvals will alert like this.',
        defaultSession: 'DeepSeek Session',
      },
    }

    function activeLocale(ctx) {
      const snapshot = ctx?.locale?.getLocale?.()
      return typeof snapshot?.active === 'string' ? snapshot.active : ''
    }

    function getCopy(ctx) {
      return activeLocale(ctx).toLowerCase().startsWith('zh') ? COPY.zh : COPY.en
    }

    function formatDurationClient(ms, ctx) {
      const totalSec = Math.max(1, Math.round((Number(ms) || 0) / 1000))
      const zh = activeLocale(ctx).toLowerCase().startsWith('zh')
      if (totalSec < 60) return zh ? `${totalSec} 秒` : `${totalSec}s`
      const mins = Math.floor(totalSec / 60)
      const secs = totalSec % 60
      if (secs === 0) return zh ? `${mins} 分钟` : `${mins}m`
      return zh ? `${mins} 分 ${secs} 秒` : `${mins}m ${secs}s`
    }

    function normalizeConfig(raw) {
      const src = raw && typeof raw === 'object' ? raw : {}
      return {
        enabled: src.enabled !== undefined ? Boolean(src.enabled) : DEFAULTS.enabled,
        onlyWhenUnfocused: src.onlyWhenUnfocused !== undefined ? Boolean(src.onlyWhenUnfocused) : DEFAULTS.onlyWhenUnfocused,
        minDurationSec: Math.max(0, Number.isFinite(Number(src.minDurationSec)) ? Number(src.minDurationSec) : DEFAULTS.minDurationSec),
        notifyOnComplete: src.notifyOnComplete !== undefined ? Boolean(src.notifyOnComplete) : DEFAULTS.notifyOnComplete,
        notifyOnError: src.notifyOnError !== undefined ? Boolean(src.notifyOnError) : DEFAULTS.notifyOnError,
        notifyOnApproval: src.notifyOnApproval !== undefined ? Boolean(src.notifyOnApproval) : DEFAULTS.notifyOnApproval,
        soundEnabled: src.soundEnabled !== undefined ? Boolean(src.soundEnabled) : DEFAULTS.soundEnabled,
        soundStyle: SOUND_STYLES.includes(src.soundStyle) ? src.soundStyle : DEFAULTS.soundStyle,
        soundVolume: Math.min(100, Math.max(0, Number.isFinite(Number(src.soundVolume)) ? Number(src.soundVolume) : DEFAULTS.soundVolume)),
        cooldownSec: Math.max(0, Number.isFinite(Number(src.cooldownSec)) ? Number(src.cooldownSec) : DEFAULTS.cooldownSec),
      }
    }

    function configsEqual(a, b) {
      return (
        a.enabled === b.enabled
        && a.onlyWhenUnfocused === b.onlyWhenUnfocused
        && a.minDurationSec === b.minDurationSec
        && a.notifyOnComplete === b.notifyOnComplete
        && a.notifyOnError === b.notifyOnError
        && a.notifyOnApproval === b.notifyOnApproval
        && a.soundEnabled === b.soundEnabled
        && a.soundStyle === b.soundStyle
        && a.soundVolume === b.soundVolume
        && a.cooldownSec === b.cooldownSec
      )
    }

    function unwrap(res) {
      if (res && res.ok === true) return res.value
      const msg = res?.error ? `${res.error.code || 'ERROR'}: ${res.error.message || 'Unknown error'}` : 'Remote call failed'
      throw new Error(msg)
    }

    let audioCtx = null
    function playChime(style, volumePercent, urgent = false) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext
        if (!AC) return
        if (!audioCtx || audioCtx.state === 'closed') {
          audioCtx = new AC()
        }
        if (audioCtx.state === 'suspended') {
          audioCtx.resume().catch(() => {})
        }
        const vol = Math.min(1, Math.max(0, (Number(volumePercent) || 45) / 100)) * 0.22
        if (vol <= 0.001) return

        const presets = {
          chime: { type: 'sine', notes: urgent ? [523.25, 659.25, 783.99] : [523.25, 783.99], step: 0.11, decay: 0.42 },
          glass: { type: 'triangle', notes: urgent ? [659.25, 880, 1174.66] : [659.25, 987.77], step: 0.09, decay: 0.36 },
          pulse: { type: 'sine', notes: urgent ? [440, 587.33, 659.25] : [440, 587.33], step: 0.12, decay: 0.3 },
        }
        const preset = presets[style] || presets.chime
        const start = audioCtx.currentTime + 0.02

        preset.notes.forEach((freq, idx) => {
          const t0 = start + idx * preset.step
          const osc = audioCtx.createOscillator()
          const gain = audioCtx.createGain()
          osc.type = preset.type
          osc.frequency.setValueAtTime(freq, t0)
          gain.gain.setValueAtTime(0.0001, t0)
          gain.gain.linearRampToValueAtTime(vol, t0 + 0.018)
          gain.gain.exponentialRampToValueAtTime(0.0001, t0 + preset.decay)
          osc.connect(gain)
          gain.connect(audioCtx.destination)
          osc.start(t0)
          osc.stop(t0 + preset.decay + 0.03)
        })
      } catch {
        /* ignore Web Audio restrictions when blocked by autoplay policy */
      }
    }

    function sendDesktopNotification(title, body, tag) {
      try {
        if (typeof window === 'undefined' || !('Notification' in window)) return false
        if (window.Notification.permission !== 'granted') return false
        const notif = new window.Notification(title, { body, tag: tag || 'dsh-turn-notify' })
        notif.onclick = () => {
          try {
            window.focus()
            notif.close()
          } catch {
            /* ignore */
          }
        }
        return true
      } catch {
        return false
      }
    }

    function isWindowFocused() {
      try {
        if (typeof document === 'undefined') return false
        return Boolean(document.hasFocus() && document.visibilityState === 'visible')
      } catch {
        return false
      }
    }

    /* Pure tracker state machine matching lib/notify-logic.js */
    function createClientTracker() {
      let initialized = false
      let lastNotifiedAt = 0
      const sessions = new Map()

      function canNotify(now, focused, cfg) {
        if (!cfg.enabled) return false
        if (cfg.onlyWhenUnfocused && focused) return false
        if (cfg.cooldownSec > 0 && lastNotifiedAt > 0 && (now - lastNotifiedAt) < cfg.cooldownSec * 1000) return false
        return true
      }

      return {
        onStatusMap(map, now, focused, cfg) {
          const entries = map && typeof map[Symbol.iterator] === 'function' ? [...map] : []
          if (!initialized) {
            initialized = true
            for (const [id, st] of entries) {
              if (!id) continue
              sessions.set(id, {
                running: Boolean(st?.running),
                startedAt: st?.running ? now : null,
                lastPendingKey: st?.pendingInteraction?.key || null,
              })
            }
            return []
          }
          const alerts = []
          for (const [id, st] of entries) {
            if (!id) continue
            const running = Boolean(st?.running)
            const pendingKey = st?.pendingInteraction?.key || null
            let prev = sessions.get(id)
            if (!prev) {
              prev = { running, startedAt: running ? now : null, lastPendingKey: null }
              sessions.set(id, prev)
            } else {
              if (!prev.running && running) {
                prev.startedAt = now
              } else if (prev.running && !running) {
                const durationMs = prev.startedAt != null ? Math.max(0, now - prev.startedAt) : 0
                prev.startedAt = null
                if (cfg.notifyOnComplete && durationMs >= cfg.minDurationSec * 1000 && canNotify(now, focused, cfg)) {
                  lastNotifiedAt = now
                  alerts.push({ kind: 'complete', sessionId: id, durationMs })
                }
              }
              prev.running = running
            }

            if (pendingKey && pendingKey !== prev.lastPendingKey) {
              prev.lastPendingKey = pendingKey
              const k = String(st?.pendingInteraction?.kind || '').toLowerCase()
              const alertKind = k.includes('question') ? 'question' : 'approval'
              if (cfg.notifyOnApproval && canNotify(now, focused, cfg)) {
                lastNotifiedAt = now
                alerts.push({ kind: alertKind, sessionId: id, durationMs: 0 })
              }
            } else if (!pendingKey) {
              prev.lastPendingKey = null
            }
          }
          return alerts
        },
        onError(sessionId, errorText, now, focused, cfg) {
          if (!cfg.notifyOnError || !canNotify(now, focused, cfg)) return null
          lastNotifiedAt = now
          return { kind: 'error', sessionId, errorText: String(errorText || '') }
        },
      }
    }

    let storeState = {
      loaded: false,
      loading: false,
      error: null,
      writable: true,
      revision: undefined,
      config: { ...DEFAULTS },
    }
    const listeners = new Set()
    let inflightLoad = null

    function setStore(patch) {
      storeState = { ...storeState, ...patch }
      for (const l of [...listeners]) l()
    }

    function subscribeStore(l) {
      listeners.add(l)
      return () => listeners.delete(l)
    }

    function getStoreSnapshot() {
      return storeState
    }

    function loadSettings(ctx) {
      if (!ctx?.remote?.settings) return Promise.resolve()
      if (inflightLoad) return inflightLoad
      setStore({ loading: true, error: null })
      inflightLoad = ctx.remote.settings
        .describe()
        .then(unwrap)
        .then((settingsRes) => {
          const nsEntry = (settingsRes?.namespaces || []).find((n) => n?.ns === SETTINGS_NS)
          setStore({
            loaded: true,
            loading: false,
            error: null,
            writable: settingsRes?.writable !== false,
            revision: nsEntry?.revision,
            config: normalizeConfig(nsEntry?.value),
          })
        })
        .catch((err) => {
          setStore({ loading: false, error: String(err?.message || err) })
        })
        .finally(() => {
          inflightLoad = null
        })
      return inflightLoad
    }

    const CSS = `
.dtn-root{max-width:740px;padding:4px 0 32px;color:var(--dsw-alias-label-primary);font:inherit}
.dtn-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;margin-bottom:16px}
.dtn-head__copy{min-width:0;flex:1}
.dtn-title{margin:0;font-size:18px;font-weight:650;letter-spacing:-.015em;line-height:1.3}
.dtn-subtitle{margin:5px 0 0;font-size:12.5px;line-height:1.55;color:var(--dsw-alias-label-secondary)}
.dtn-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:32px;padding:0 12px;border-radius:8px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;font-weight:500;line-height:1;white-space:nowrap;flex-shrink:0;cursor:pointer;transition:background-color .14s ease,border-color .14s ease,opacity .14s ease}
.dtn-btn:hover:not(:disabled){background:var(--dsw-alias-bg-skeleton)}
.dtn-btn:disabled{opacity:.48;cursor:not-allowed}
.dtn-btn--primary{border-color:var(--dsw-alias-brand-primary,#4d6bfe);background:var(--dsw-alias-brand-primary,#4d6bfe);color:#fff;padding:0 16px}
.dtn-btn--ghost{border-color:transparent;background:transparent;color:var(--dsw-alias-label-secondary)}
.dtn-btn--sm{height:27px;padding:0 10px;font-size:11.5px;border-radius:7px}
.dtn-card{border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-base);padding:15px 16px;margin-bottom:12px}
.dtn-card__title{margin:0 0 11px;font-size:13.5px;font-weight:600;color:var(--dsw-alias-label-primary)}
.dtn-perm{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.dtn-perm__status{display:inline-flex;align-items:center;gap:8px;font-size:12.5px;font-weight:500}
.dtn-dot{width:8px;height:8px;border-radius:50%;flex:none}
.dtn-dot--ok{background:#22c55e}
.dtn-dot--warn{background:#f59e0b}
.dtn-dot--err{background:#ef4444}
.dtn-perm__actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.dtn-switch-row{display:flex;align-items:flex-start;justify-content:space-between;gap:14px;padding:8px 0}
.dtn-switch-row+.dtn-switch-row{border-top:1px solid var(--dsw-alias-border-l1)}
.dtn-switch-row__copy{min-width:0;flex:1}
.dtn-switch-row__title{font-size:13px;font-weight:550;line-height:1.35}
.dtn-switch-row__desc{margin-top:3px;font-size:11.5px;line-height:1.45;color:var(--dsw-alias-label-secondary)}
.dtn-toggle{position:relative;width:38px;height:22px;border-radius:999px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-skeleton);padding:0;cursor:pointer;flex:none;transition:background-color .16s ease,border-color .16s ease}
.dtn-toggle[data-checked="true"]{background:var(--dsw-alias-brand-primary,#4d6bfe);border-color:var(--dsw-alias-brand-primary,#4d6bfe)}
.dtn-toggle__thumb{position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.18);transition:transform .16s ease}
.dtn-toggle[data-checked="true"] .dtn-toggle__thumb{transform:translateX(16px)}
.dtn-toggle:disabled{opacity:.5;cursor:not-allowed}
.dtn-grid2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
@media (max-width:560px){.dtn-grid2{grid-template-columns:1fr}}
.dtn-label{display:block;font-size:12px;font-weight:550;margin-bottom:5px;color:var(--dsw-alias-label-primary)}
.dtn-input{width:100%;height:34px;box-sizing:border-box;padding:0 10px;border-radius:8px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;outline:none}
.dtn-input:focus{border-color:var(--dsw-alias-brand-primary,#4d6bfe);box-shadow:0 0 0 2px rgba(77,107,254,.15)}
.dtn-seg{display:inline-flex;padding:3px;border-radius:9px;background:var(--dsw-alias-bg-skeleton);border:1px solid var(--dsw-alias-border-l1)}
.dtn-seg__btn{height:28px;padding:0 12px;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;font-weight:500;cursor:pointer;white-space:nowrap}
.dtn-seg__btn[data-active="true"]{background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);box-shadow:0 1px 2px rgba(15,23,42,.08)}
.dtn-range{width:100%;accent-color:var(--dsw-alias-brand-primary,#4d6bfe);cursor:pointer}
.dtn-banner{padding:10px 12px;border-radius:9px;font-size:12px;background:var(--dsw-alias-bg-skeleton);color:var(--dsw-alias-label-secondary);margin-bottom:12px;display:flex;align-items:center;justify-content:space-between;gap:10px}
.dtn-banner--err{background:rgba(239,68,68,.1);color:#dc2626}
.dtn-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:14px}
.dtn-foot__status{font-size:12px;font-weight:500;min-height:20px}
.dtn-foot__status--ok{color:#16a34a}
.dtn-foot__status--err{color:#dc2626}
.dtn-foot__actions{display:flex;align-items:center;gap:8px;margin-left:auto}
`

    function installStyles() {
      const existing = document.getElementById('dsh-turn-notify-style')
      if (existing) return () => {}
      const style = document.createElement('style')
      style.id = 'dsh-turn-notify-style'
      style.textContent = CSS
      document.head.appendChild(style)
      return () => style.remove()
    }

    /**
     * Distinctive monochrome outline icon: bell with twin radio signal arcs.
     */
    function TurnNotifyNavIcon(props) {
      const size = props?.size || 16
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 18 18',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.55,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
          focusable: false,
        },
        h('path', { d: 'M12.7 7.6a3.7 3.7 0 1 0-7.4 0c0 3.2-1.4 4.3-1.9 4.8h11.2c-.5-.5-1.9-1.6-1.9-4.8Z' }),
        h('path', { d: 'M7.5 14.3a1.6 1.6 0 0 0 3 0' }),
        h('path', { d: 'M14.7 4.2a4.8 4.8 0 0 1 1.1 3.1' }),
        h('path', { d: 'M3.3 4.2A4.8 4.8 0 0 0 2.2 7.3' }),
      )
    }

    function Toggle({ checked, disabled, onChange }) {
      return h(
        'button',
        {
          type: 'button',
          role: 'switch',
          'aria-checked': checked ? 'true' : 'false',
          'data-checked': checked ? 'true' : 'false',
          disabled,
          className: 'dtn-toggle',
          onClick: () => onChange(!checked),
        },
        h('span', { className: 'dtn-toggle__thumb' }),
      )
    }

    function makeSettingsTab(ctx) {
      return function TurnNotifySettingsTab() {
        const snap = useSyncExternalStore(subscribeStore, getStoreSnapshot)
        const [draft, setDraft] = useState(snap.config)
        const [saving, setSaving] = useState(false)
        const [feedback, setFeedback] = useState(null)
        const [perm, setPerm] = useState(() => {
          if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported'
          return window.Notification.permission || 'default'
        })

        const t = getCopy(ctx)

        useEffect(() => {
          if (!snap.loaded && !snap.loading) loadSettings(ctx)
        }, [])

        useEffect(() => {
          setDraft(snap.config)
        }, [snap.config])

        const isDirty = useMemo(() => !configsEqual(draft, snap.config), [draft, snap.config])

        const updateField = (key, value) => {
          setFeedback(null)
          setDraft((prev) => ({ ...prev, [key]: value }))
        }

        const onRequestPermission = async () => {
          if (typeof window === 'undefined' || !('Notification' in window)) return
          try {
            const nextPerm = await window.Notification.requestPermission()
            setPerm(nextPerm)
          } catch {
            /* ignore */
          }
        }

        const onSendTest = async () => {
          if (perm === 'default' && typeof window !== 'undefined' && 'Notification' in window) {
            await onRequestPermission()
          }
          sendDesktopNotification(t.testNotifTitle, t.testNotifBody, 'dsh-turn-notify-test')
          if (draft.soundEnabled) {
            playChime(draft.soundStyle, draft.soundVolume, false)
          }
          setFeedback({ kind: 'ok', text: t.testSent })
        }

        const onSave = async () => {
          if (!snap.writable || saving || !isDirty) return
          setSaving(true)
          setFeedback(null)
          try {
            unwrap(await ctx.remote.settings.update(SETTINGS_NS, draft, snap.revision))
            await loadSettings(ctx)
            setFeedback({ kind: 'ok', text: t.saved })
          } catch (err) {
            setFeedback({ kind: 'err', text: `${t.saveFailed}: ${String(err?.message || err)}` })
          } finally {
            setSaving(false)
          }
        }

        const permLabel =
          perm === 'granted'
            ? t.permGranted
            : perm === 'denied'
              ? t.permDenied
              : perm === 'unsupported'
                ? t.permUnsupported
                : t.permDefault
        const permDotClass = perm === 'granted' ? 'dtn-dot--ok' : perm === 'denied' ? 'dtn-dot--err' : 'dtn-dot--warn'

        return h(
          'div',
          { className: 'dtn-root' },
          h(
            'div',
            { className: 'dtn-head' },
            h(
              'div',
              { className: 'dtn-head__copy' },
              h('h2', { className: 'dtn-title' }, t.title),
              h('p', { className: 'dtn-subtitle' }, t.subtitle),
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'dtn-btn',
                disabled: snap.loading,
                onClick: () => loadSettings(ctx),
              },
              snap.loading ? t.refreshing : t.refresh,
            ),
          ),

          !snap.writable ? h('div', { className: 'dtn-banner' }, t.readonly) : null,
          snap.error
            ? h(
                'div',
                { className: 'dtn-banner dtn-banner--err' },
                h('span', null, `${t.loadError}: ${snap.error}`),
                h('button', { type: 'button', className: 'dtn-btn dtn-btn--sm', onClick: () => loadSettings(ctx) }, t.retry),
              )
            : null,

          h(
            'div',
            { className: 'dtn-card' },
            h('h3', { className: 'dtn-card__title' }, t.permTitle),
            h(
              'div',
              { className: 'dtn-perm' },
              h(
                'div',
                { className: 'dtn-perm__status' },
                h('span', { className: `dtn-dot ${permDotClass}` }),
                h('span', null, permLabel),
              ),
              h(
                'div',
                { className: 'dtn-perm__actions' },
                perm === 'default'
                  ? h('button', { type: 'button', className: 'dtn-btn dtn-btn--sm', onClick: onRequestPermission }, t.requestPermBtn)
                  : null,
                h('button', { type: 'button', className: 'dtn-btn dtn-btn--sm dtn-btn--primary', onClick: onSendTest }, t.testNotifyBtn),
              ),
            ),
          ),

          h(
            'div',
            { className: 'dtn-card' },
            h('h3', { className: 'dtn-card__title' }, t.triggersTitle),
            h(
              'div',
              { className: 'dtn-switch-row', style: { paddingTop: 0 } },
              h(
                'div',
                { className: 'dtn-switch-row__copy' },
                h('div', { className: 'dtn-switch-row__title' }, t.masterLabel),
                h('div', { className: 'dtn-switch-row__desc' }, t.masterDesc),
              ),
              h(Toggle, { checked: draft.enabled, disabled: !snap.writable || saving, onChange: (v) => updateField('enabled', v) }),
            ),
            h(
              'div',
              { className: 'dtn-switch-row' },
              h(
                'div',
                { className: 'dtn-switch-row__copy' },
                h('div', { className: 'dtn-switch-row__title' }, t.unfocusedLabel),
                h('div', { className: 'dtn-switch-row__desc' }, t.unfocusedDesc),
              ),
              h(Toggle, {
                checked: draft.onlyWhenUnfocused,
                disabled: !snap.writable || saving || !draft.enabled,
                onChange: (v) => updateField('onlyWhenUnfocused', v),
              }),
            ),
            h(
              'div',
              { className: 'dtn-switch-row' },
              h(
                'div',
                { className: 'dtn-switch-row__copy' },
                h('div', { className: 'dtn-switch-row__title' }, t.completeLabel),
                h('div', { className: 'dtn-switch-row__desc' }, t.completeDesc),
              ),
              h(Toggle, {
                checked: draft.notifyOnComplete,
                disabled: !snap.writable || saving || !draft.enabled,
                onChange: (v) => updateField('notifyOnComplete', v),
              }),
            ),
            h(
              'div',
              { className: 'dtn-switch-row' },
              h(
                'div',
                { className: 'dtn-switch-row__copy' },
                h('div', { className: 'dtn-switch-row__title' }, t.approvalLabel),
                h('div', { className: 'dtn-switch-row__desc' }, t.approvalDesc),
              ),
              h(Toggle, {
                checked: draft.notifyOnApproval,
                disabled: !snap.writable || saving || !draft.enabled,
                onChange: (v) => updateField('notifyOnApproval', v),
              }),
            ),
            h(
              'div',
              { className: 'dtn-switch-row' },
              h(
                'div',
                { className: 'dtn-switch-row__copy' },
                h('div', { className: 'dtn-switch-row__title' }, t.errorLabel),
                h('div', { className: 'dtn-switch-row__desc' }, t.errorDesc),
              ),
              h(Toggle, {
                checked: draft.notifyOnError,
                disabled: !snap.writable || saving || !draft.enabled,
                onChange: (v) => updateField('notifyOnError', v),
              }),
            ),
            h(
              'div',
              { className: 'dtn-grid2', style: { paddingTop: 10, borderTop: '1px solid var(--dsw-alias-border-l1)' } },
              h(
                'div',
                null,
                h('label', { className: 'dtn-label' }, t.minDurationLabel),
                h('input', {
                  type: 'number',
                  min: 0,
                  max: 3600,
                  className: 'dtn-input',
                  disabled: !snap.writable || saving || !draft.enabled,
                  value: draft.minDurationSec,
                  onChange: (e) => updateField('minDurationSec', Math.max(0, Number(e.target.value) || 0)),
                }),
              ),
              h(
                'div',
                null,
                h('label', { className: 'dtn-label' }, t.cooldownLabel),
                h('input', {
                  type: 'number',
                  min: 0,
                  max: 300,
                  className: 'dtn-input',
                  disabled: !snap.writable || saving || !draft.enabled,
                  value: draft.cooldownSec,
                  onChange: (e) => updateField('cooldownSec', Math.max(0, Number(e.target.value) || 0)),
                }),
              ),
            ),
          ),

          h(
            'div',
            { className: 'dtn-card' },
            h('h3', { className: 'dtn-card__title' }, t.soundTitle),
            h(
              'div',
              { className: 'dtn-switch-row', style: { paddingTop: 0 } },
              h(
                'div',
                { className: 'dtn-switch-row__copy' },
                h('div', { className: 'dtn-switch-row__title' }, t.soundLabel),
                h('div', { className: 'dtn-switch-row__desc' }, t.soundDesc),
              ),
              h(Toggle, {
                checked: draft.soundEnabled,
                disabled: !snap.writable || saving || !draft.enabled,
                onChange: (v) => updateField('soundEnabled', v),
              }),
            ),
            h(
              'div',
              { className: 'dtn-switch-row', style: { alignItems: 'center' } },
              h('div', { className: 'dtn-switch-row__title' }, t.soundStyleLabel),
              h(
                'div',
                { className: 'dtn-seg' },
                SOUND_STYLES.map((st) =>
                  h(
                    'button',
                    {
                      key: st,
                      type: 'button',
                      className: 'dtn-seg__btn',
                      'data-active': draft.soundStyle === st ? 'true' : 'false',
                      disabled: !snap.writable || saving || !draft.soundEnabled,
                      onClick: () => {
                        updateField('soundStyle', st)
                        playChime(st, draft.soundVolume, false)
                      },
                    },
                    t[`style${st}`],
                  ),
                ),
              ),
            ),
            h(
              'div',
              { style: { paddingTop: 10, borderTop: '1px solid var(--dsw-alias-border-l1)' } },
              h(
                'div',
                { style: { display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 12, fontWeight: 550 } },
                h('span', null, t.volumeLabel),
                h('span', { style: { color: 'var(--dsw-alias-label-secondary)' } }, `${draft.soundVolume}%`),
              ),
              h('input', {
                type: 'range',
                min: 0,
                max: 100,
                step: 5,
                className: 'dtn-range',
                disabled: !snap.writable || saving || !draft.soundEnabled,
                value: draft.soundVolume,
                onChange: (e) => updateField('soundVolume', Number(e.target.value)),
              }),
            ),
          ),

          h(
            'div',
            { className: 'dtn-foot' },
            h(
              'div',
              {
                className: feedback
                  ? `dtn-foot__status ${feedback.kind === 'ok' ? 'dtn-foot__status--ok' : 'dtn-foot__status--err'}`
                  : 'dtn-foot__status',
              },
              feedback ? feedback.text : null,
            ),
            h(
              'div',
              { className: 'dtn-foot__actions' },
              isDirty
                ? h(
                    'button',
                    {
                      type: 'button',
                      className: 'dtn-btn dtn-btn--ghost',
                      disabled: saving,
                      onClick: () => {
                        setFeedback(null)
                        setDraft(snap.config)
                      },
                    },
                    t.reset,
                  )
                : null,
              h(
                'button',
                {
                  type: 'button',
                  className: 'dtn-btn dtn-btn--primary',
                  disabled: !snap.writable || saving || !isDirty,
                  onClick: onSave,
                },
                saving ? t.saving : t.save,
              ),
            ),
          ),
        )
      }
    }

    return {
      name: 'dsh-turn-notify',
      inject: ['slots', 'locale', 'remote', 'remote.settings', 'uiSession', 'sessions'],

      apply(ctx) {
        ctx.effect(installStyles)
        loadSettings(ctx)

        const tracker = createClientTracker()

        function resolveSessionTitle(sessionId) {
          try {
            const listSnap = ctx.sessions?.list?.getSnapshot?.()
            const found = (listSnap?.items || []).find((row) => row?.sessionId === sessionId)
            return found?.title || getCopy(ctx).defaultSession
          } catch {
            return getCopy(ctx).defaultSession
          }
        }

        function fireAlert(ev) {
          if (!ev) return
          const cfg = storeState.config
          const copy = getCopy(ctx)
          const title = resolveSessionTitle(ev.sessionId)
          if (ev.kind === 'complete') {
            sendDesktopNotification(
              copy.notifCompleteTitle,
              copy.notifCompleteBody(title, formatDurationClient(ev.durationMs, ctx)),
              `dtn-complete-${ev.sessionId}`,
            )
            if (cfg.soundEnabled) playChime(cfg.soundStyle, cfg.soundVolume, false)
          } else if (ev.kind === 'approval') {
            sendDesktopNotification(copy.notifApprovalTitle, copy.notifApprovalBody(title), `dtn-approval-${ev.sessionId}`)
            if (cfg.soundEnabled) playChime(cfg.soundStyle, cfg.soundVolume, true)
          } else if (ev.kind === 'question') {
            sendDesktopNotification(copy.notifQuestionTitle, copy.notifQuestionBody(title), `dtn-question-${ev.sessionId}`)
            if (cfg.soundEnabled) playChime(cfg.soundStyle, cfg.soundVolume, true)
          } else if (ev.kind === 'error') {
            sendDesktopNotification(copy.notifErrorTitle, copy.notifErrorBody(title, ev.errorText), `dtn-error-${ev.sessionId}`)
            if (cfg.soundEnabled) playChime(cfg.soundStyle, cfg.soundVolume, true)
          }
        }

        ctx.effect(() => {
          const disposers = []

          if (ctx.uiSession?.sessionStatus?.subscribe) {
            const initialSnap = ctx.uiSession.sessionStatus.getSnapshot?.()
            if (initialSnap) {
              tracker.onStatusMap(initialSnap, Date.now(), isWindowFocused(), storeState.config)
            }
            disposers.push(
              ctx.uiSession.sessionStatus.subscribe(() => {
                const snap = ctx.uiSession.sessionStatus.getSnapshot?.()
                const alerts = tracker.onStatusMap(snap, Date.now(), isWindowFocused(), storeState.config)
                for (const alert of alerts) fireAlert(alert)
              }),
            )
          } else {
            // DSH 0.3.x: synthesize status map from sessions.list + api-session/status + uiSession.pendingInteractions
            const runningBySession = new Map()
            let pendingBySession = new Map()

            try {
              const items = ctx.sessions?.list?.getSnapshot?.()?.items || []
              for (const row of items) {
                if (row?.sessionId) runningBySession.set(row.sessionId, Boolean(row.running))
              }
            } catch {
              /* ignore */
            }
            try {
              const pSnap = ctx.uiSession?.pendingInteractions?.getSnapshot?.()
              if (pSnap && typeof pSnap[Symbol.iterator] === 'function') {
                pendingBySession = new Map(pSnap)
              }
            } catch {
              /* ignore */
            }

            const buildMergedMap = () => {
              const merged = new Map()
              for (const [id, running] of runningBySession) {
                merged.set(id, { running: Boolean(running), pendingInteraction: pendingBySession.get(id) })
              }
              for (const [id, pending] of pendingBySession) {
                if (!merged.has(id)) {
                  merged.set(id, { running: false, pendingInteraction: pending })
                }
              }
              return merged
            }

            tracker.onStatusMap(buildMergedMap(), Date.now(), isWindowFocused(), storeState.config)

            if (typeof ctx.uiSession?.pendingInteractions?.subscribe === 'function') {
              disposers.push(
                ctx.uiSession.pendingInteractions.subscribe(() => {
                  const nextPending = ctx.uiSession.pendingInteractions.getSnapshot?.()
                  pendingBySession = nextPending && typeof nextPending[Symbol.iterator] === 'function'
                    ? new Map(nextPending)
                    : new Map()
                  const alerts = tracker.onStatusMap(buildMergedMap(), Date.now(), isWindowFocused(), storeState.config)
                  for (const alert of alerts) fireAlert(alert)
                }),
              )
            }

            if (typeof ctx.remote?.$on === 'function') {
              try {
                disposers.push(
                  ctx.remote.$on('api-session/status', (sessionId, running) => {
                    if (!sessionId) return
                    runningBySession.set(sessionId, Boolean(running))
                    const alerts = tracker.onStatusMap(buildMergedMap(), Date.now(), isWindowFocused(), storeState.config)
                    for (const alert of alerts) fireAlert(alert)
                  }),
                )
              } catch {
                /* optional remote status */
              }
            }
          }

          if (typeof ctx.remote?.$on === 'function') {
            try {
              disposers.push(ctx.remote.$on('settings/document-updated', () => loadSettings(ctx)))
              disposers.push(
                ctx.remote.$on('api-session/error', (sessionId, errText) => {
                  const ev = tracker.onError(sessionId, errText, Date.now(), isWindowFocused(), storeState.config)
                  if (ev) fireAlert(ev)
                }),
              )
            } catch {
              /* optional remote hooks */
            }
          }

          return () => {
            for (const d of disposers) d?.()
          }
        })

        const TurnNotifySettingsTab = makeSettingsTab(ctx)

        ctx.slots.inject('settings.section', () =>
          ctx.slots.register(
            {
              name: 'settings.section',
              id: SETTINGS_NS,
              order: 44,
              label: () => getCopy(ctx).tabLabel,
            },
            TurnNotifySettingsTab,
          ),
        )

        ctx.slots.inject('settings.section.icon', () =>
          ctx.slots.register(
            {
              name: 'settings.section.icon',
              id: SETTINGS_NS,
            },
            TurnNotifyNavIcon,
          ),
        )
      },
    }
  },
})
