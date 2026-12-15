/**
 * Dual-Mode browser experience for DeepSeek Harness.
 * - `settings.section.icon`: distinctive orchestrator/worker split-flow icon
 * - `settings.section`: industrial-grade Settings -> Dual-Mode configuration page
 * - `conversation.input.model.label`: rich Orchestrator-style composer pill
 *   displaying `Dual-Mode` alongside active Planner -> Worker routing
 */
window.__ModuleLoader__.load({
  id: 'dsh-dual-mode',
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

    const SETTINGS_NS = 'dual-mode'
    const DUAL_MODE_PROVIDER = 'dual-mode'
    const DEFAULTS = {
      plannerProvider: 'deepseek-official',
      plannerModel: 'deepseek-flash',
      workerProvider: 'deepseek-official',
      workerModel: 'deepseek-flash',
      routingMode: 'plan-mode',
      auxiliaryTarget: 'worker',
    }

    const COPY = {
      zh: {
        tabLabel: '双模型协作',
        title: 'Dual-Mode 双模型协作',
        subtitle: '作为独立可切换模型运行。未切到 Dual-Mode 时零开销；切换后自动按阶段把请求分发给「思考模型」与「工人模型」。',
        refresh: '刷新',
        refreshing: '刷新中…',
        loading: '正在读取模型目录与配置…',
        loadError: '加载失败',
        retry: '重试',
        readonly: '当前 profile 配置不可写（只读模式）。',
        topoTitle: '当前调度链路',
        plannerBadge: '思考',
        workerBadge: '工人',
        swapTitle: '互换思考与工人模型',
        modeTagPlan: 'Plan Mode 联动',
        modeTagAuto: 'Auto-Orchestrator',
        sameModelInline: '当前双方指向同一模型 — 坑位已就绪，随时可切分角色',
        roleSection: '模型角色分配',
        plannerLabel: '思考模型（Planner / Orchestrator）',
        plannerHint: '负责方案规划、只读调研、架构决策与卡壳复盘',
        workerLabel: '工人模型（Worker / Executor）',
        workerHint: '负责按方案写代码、改文件、执行命令与跑校验',
        customSuffix: '（未在当前在线目录）',
        strategySection: '阶段切换策略',
        recommended: '推荐',
        planModeTitle: '原生 Plan Mode 联动',
        planModeDesc: '开启 /plan 时由思考模型规划；批准退出后自动切给工人模型执行。零额外提示词注入，最稳定。',
        autoModeTitle: '自动两阶段交接',
        autoModeDesc: '每轮先由思考模型评估；简单问答直接答，改代码时调用交接工具转给工人，遇阻自动退回思考模型。',
        auxSection: '辅助后台调用',
        auxHint: '会话标题生成、摘要、上下文压缩等后台调用的默认去向',
        auxWorker: '工人模型',
        auxPlanner: '思考模型',
        reset: '撤销改动',
        save: '保存配置',
        saving: '保存中…',
        saved: '已保存并即时生效',
        saveFailed: '保存失败',
        usageHint: '在聊天框左下角模型选择器切换为 Dual-Mode 即可启用；会话内可用 /dual 查看或手动切阶段。',
        pillModePlan: 'Plan 联动',
        pillModeAuto: '自动交接',
      },
      en: {
        tabLabel: 'Dual-Mode',
        title: 'Dual-Mode Orchestration',
        subtitle: 'Runs as an optional switchable model. Zero overhead on other models; routes requests between Planner and Worker once selected.',
        refresh: 'Refresh',
        refreshing: 'Refreshing…',
        loading: 'Loading model catalog & settings…',
        loadError: 'Failed to load',
        retry: 'Retry',
        readonly: 'This profile is currently read-only.',
        topoTitle: 'Active Pipeline',
        plannerBadge: 'Planner',
        workerBadge: 'Worker',
        swapTitle: 'Swap Planner and Worker models',
        modeTagPlan: 'Plan Mode Sync',
        modeTagAuto: 'Auto-Orchestrator',
        sameModelInline: 'Both roles use the same model — slot ready whenever you want to split them',
        roleSection: 'Role Assignment',
        plannerLabel: 'Planner Model (Orchestrator)',
        plannerHint: 'Planning, read-only exploration, architecture & escalations',
        workerLabel: 'Worker Model (Executor)',
        workerHint: 'Code edits, shell commands & verification loops',
        customSuffix: ' (unlisted)',
        strategySection: 'Routing Strategy',
        recommended: 'Recommended',
        planModeTitle: 'Native Plan Mode Sync',
        planModeDesc: 'Uses Planner while /plan is active; switches to Worker upon plan approval. Zero extra prompt injection.',
        autoModeTitle: 'Auto-Orchestrator',
        autoModeDesc: 'Starts every turn on Planner, hands off edits to Worker via tool call, and escalates back when blocked.',
        auxSection: 'Auxiliary Calls',
        auxHint: 'Default target for session titles, summaries, and context compaction',
        auxWorker: 'Worker',
        auxPlanner: 'Planner',
        reset: 'Reset',
        save: 'Save Settings',
        saving: 'Saving…',
        saved: 'Saved & applied live',
        saveFailed: 'Save failed',
        usageHint: 'Select Dual-Mode in the composer model picker to activate; run /dual in chat to inspect or switch phases.',
        pillModePlan: 'Plan',
        pillModeAuto: 'Auto',
      },
    }

    function activeLocale(ctx) {
      const snapshot = ctx?.locale?.getLocale?.()
      return typeof snapshot?.active === 'string' ? snapshot.active : ''
    }

    function isChinese(ctx) {
      return activeLocale(ctx).toLowerCase().startsWith('zh')
    }

    function getCopy(ctx) {
      return isChinese(ctx) ? COPY.zh : COPY.en
    }

    function encodeSelection(provider, model) {
      return `${provider}::${model}`
    }

    function decodeSelection(value) {
      const idx = String(value || '').indexOf('::')
      if (idx === -1) return null
      return {
        provider: value.slice(0, idx),
        model: value.slice(idx + 2),
      }
    }

    function normalizeConfig(value) {
      const raw = value && typeof value === 'object' ? value : {}
      return {
        plannerProvider: typeof raw.plannerProvider === 'string' && raw.plannerProvider ? raw.plannerProvider : DEFAULTS.plannerProvider,
        plannerModel: typeof raw.plannerModel === 'string' && raw.plannerModel ? raw.plannerModel : DEFAULTS.plannerModel,
        workerProvider: typeof raw.workerProvider === 'string' && raw.workerProvider ? raw.workerProvider : DEFAULTS.workerProvider,
        workerModel: typeof raw.workerModel === 'string' && raw.workerModel ? raw.workerModel : DEFAULTS.workerModel,
        routingMode: raw.routingMode === 'auto-orchestrator' ? 'auto-orchestrator' : 'plan-mode',
        auxiliaryTarget: raw.auxiliaryTarget === 'planner' ? 'planner' : 'worker',
      }
    }

    function configsEqual(a, b) {
      return (
        a.plannerProvider === b.plannerProvider
        && a.plannerModel === b.plannerModel
        && a.workerProvider === b.workerProvider
        && a.workerModel === b.workerModel
        && a.routingMode === b.routingMode
        && a.auxiliaryTarget === b.auxiliaryTarget
      )
    }

    function resolveFriendlyName(groups, provider, model) {
      const g = (groups || []).find((item) => item?.id === provider)
      const m = g?.models?.find((item) => item?.id === model)
      return m?.name || model || ''
    }

    function unwrap(res) {
      if (res && res.ok === true) return res.value
      const msg = res?.error ? `${res.error.code || 'ERROR'}: ${res.error.message || 'Unknown error'}` : 'Remote call failed'
      throw new Error(msg)
    }

    /* ---------------------------------------------------------------- *
     * Shared Live Store (Settings Page + Composer Model Label)
     * ---------------------------------------------------------------- */

    let storeState = {
      loaded: false,
      loading: false,
      error: null,
      groups: [],
      writable: true,
      revision: undefined,
      config: { ...DEFAULTS },
    }
    const listeners = new Set()
    let inflightLoad = null

    function setStore(patch) {
      storeState = { ...storeState, ...patch }
      for (const listener of [...listeners]) listener()
    }

    function subscribeStore(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    }

    function getStoreSnapshot() {
      return storeState
    }

    let catalogFetcher = null

    function safeGet(ctx, name) {
      try {
        return typeof ctx?.get === 'function' ? ctx.get(name) : undefined
      } catch {
        return undefined
      }
    }

    function resolveCatalogFetcher(ctx) {
      if (catalogFetcher) return catalogFetcher
      const remoteModels = safeGet(ctx, 'remote.models')
      if (typeof remoteModels?.catalog === 'function') {
        catalogFetcher = () => remoteModels.catalog()
        return catalogFetcher
      }
      const remoteSession = safeGet(ctx, 'remote.session')
      if (typeof remoteSession?.modelCatalog === 'function') {
        catalogFetcher = () => remoteSession.modelCatalog()
        return catalogFetcher
      }
      return null
    }

    function loadShared(ctx) {
      if (!ctx?.remote?.settings) return Promise.resolve()
      const fetchCatalog = resolveCatalogFetcher(ctx)
      if (inflightLoad) return inflightLoad
      setStore({ loading: true, error: null })
      const catalogPromise = fetchCatalog
        ? fetchCatalog().then(unwrap).catch(() => ({ groups: storeState.groups }))
        : Promise.resolve({ groups: storeState.groups })
      inflightLoad = Promise.all([
        catalogPromise,
        ctx.remote.settings.describe().then(unwrap),
      ])
        .then(([catalogRes, settingsRes]) => {
          const filteredGroups = (catalogRes?.groups || []).filter((g) => g?.id && g.id !== DUAL_MODE_PROVIDER)
          const nsEntry = (settingsRes?.namespaces || []).find((n) => n?.ns === SETTINGS_NS)
          setStore({
            loaded: true,
            loading: false,
            error: null,
            groups: filteredGroups,
            writable: settingsRes?.writable !== false,
            revision: nsEntry?.revision,
            config: normalizeConfig(nsEntry?.value),
          })
        })
        .catch((err) => {
          setStore({
            loading: false,
            error: String(err?.message || err),
          })
        })
        .finally(() => {
          inflightLoad = null
        })
      return inflightLoad
    }

    /* ---------------------------------------------------------------- *
     * Styles (Native DSH Tokens)
     * ---------------------------------------------------------------- */

    const CSS = `
.ddm-root{max-width:740px;padding:4px 0 32px;color:var(--dsw-alias-label-primary);font:inherit}
.ddm-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;margin-bottom:18px}
.ddm-head__copy{min-width:0;flex:1}
.ddm-title{margin:0;font-size:18px;font-weight:650;letter-spacing:-.015em;line-height:1.3}
.ddm-subtitle{margin:5px 0 0;font-size:12.5px;line-height:1.55;color:var(--dsw-alias-label-secondary)}
.ddm-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:32px;padding:0 12px;border-radius:8px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;font-weight:500;line-height:1;white-space:nowrap;flex-shrink:0;cursor:pointer;transition:background-color .14s ease,border-color .14s ease,opacity .14s ease}
.ddm-btn:hover:not(:disabled){background:var(--dsw-alias-bg-skeleton)}
.ddm-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.ddm-btn:disabled{opacity:.48;cursor:not-allowed}
.ddm-btn--primary{border-color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-brand-primary);color:#fff;padding:0 16px}
.ddm-btn--primary:hover:not(:disabled){opacity:.92;background:var(--dsw-alias-brand-primary)}
.ddm-btn--ghost{border-color:transparent;background:transparent;color:var(--dsw-alias-label-secondary)}
.ddm-btn--ghost:hover:not(:disabled){color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-skeleton)}
.ddm-btn--icon{width:30px;height:30px;padding:0;border-radius:999px;flex:none}
.ddm-spin{animation:ddm-spin .85s linear infinite}
@keyframes ddm-spin{to{transform:rotate(360deg)}}

.ddm-topo{border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-skeleton);padding:12px 14px;margin-bottom:14px}
.ddm-topo__top{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}
.ddm-topo__label{font-size:11.5px;font-weight:600;color:var(--dsw-alias-label-secondary);letter-spacing:.02em}
.ddm-tag{display:inline-flex;align-items:center;gap:5px;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:500;background:rgba(77,107,254,.12);color:var(--dsw-alias-brand-primary);white-space:nowrap}
.ddm-topo__flow{display:flex;align-items:center;gap:10px}
.ddm-node{flex:1;min-width:0;display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:9px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base)}
.ddm-node__role{flex:none;padding:2px 7px;border-radius:6px;font-size:11px;font-weight:600;line-height:1.35}
.ddm-node__role--planner{background:rgba(77,107,254,.12);color:var(--dsw-alias-brand-primary)}
.ddm-node__role--worker{background:rgba(34,197,94,.12);color:#16a34a}
.ddm-node__name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12.5px;font-weight:550;color:var(--dsw-alias-label-primary)}
.ddm-topo__note{display:flex;align-items:center;gap:6px;margin-top:9px;font-size:11.5px;color:var(--dsw-alias-label-secondary)}
.ddm-dot{width:6px;height:6px;border-radius:50%;background:var(--dsw-alias-brand-primary);opacity:.7;flex:none}

.ddm-card{border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-base);padding:16px;margin-bottom:12px}
.ddm-card__title{margin:0 0 12px;font-size:13.5px;font-weight:600;color:var(--dsw-alias-label-primary)}
.ddm-grid2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
@media (max-width:560px){.ddm-grid2{grid-template-columns:1fr}.ddm-topo__flow{flex-direction:column;align-items:stretch}.ddm-btn--icon{align-self:center}}

.ddm-field{min-width:0}
.ddm-label{display:flex;align-items:center;gap:6px;font-size:12.5px;font-weight:550;margin-bottom:6px;color:var(--dsw-alias-label-primary)}
.ddm-select-wrap{position:relative;display:flex;align-items:center}
.ddm-select{width:100%;height:36px;box-sizing:border-box;padding:0 30px 0 11px;border-radius:8px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;appearance:none;-webkit-appearance:none;outline:none;cursor:pointer;transition:border-color .14s ease,box-shadow .14s ease;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ddm-select:hover:not(:disabled){border-color:var(--dsw-alias-label-secondary)}
.ddm-select:focus{border-color:var(--dsw-alias-brand-primary);box-shadow:0 0 0 2px rgba(77,107,254,.16)}
.ddm-select:disabled{opacity:.55;cursor:not-allowed}
.ddm-select-chev{position:absolute;right:9px;pointer-events:none;color:var(--dsw-alias-label-secondary);opacity:.75;display:flex}
.ddm-hint{font-size:11.5px;color:var(--dsw-alias-label-secondary);line-height:1.45;margin-top:5px}

.ddm-choice{position:relative;display:flex;align-items:flex-start;gap:10px;padding:12px;border-radius:10px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);cursor:pointer;transition:border-color .14s ease,background-color .14s ease}
.ddm-choice:hover{background:var(--dsw-alias-bg-skeleton)}
.ddm-choice[data-selected="true"]{border-color:var(--dsw-alias-brand-primary);background:rgba(77,107,254,.055);box-shadow:inset 0 0 0 1px rgba(77,107,254,.22)}
.ddm-choice__input{position:absolute;opacity:0;pointer-events:none}
.ddm-radio{flex:none;width:16px;height:16px;margin-top:2px;border-radius:50%;border:1.5px solid var(--dsw-alias-border-l2);box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;transition:border-color .14s ease}
.ddm-choice[data-selected="true"] .ddm-radio{border-color:var(--dsw-alias-brand-primary)}
.ddm-radio::after{content:'';width:8px;height:8px;border-radius:50%;background:var(--dsw-alias-brand-primary);transform:scale(0);transition:transform .14s ease}
.ddm-choice[data-selected="true"] .ddm-radio::after{transform:scale(1)}
.ddm-choice__body{min-width:0;flex:1}
.ddm-choice__head{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.ddm-choice__title{font-size:13px;font-weight:600;line-height:1.35}
.ddm-rec{padding:1px 6px;border-radius:999px;font-size:10.5px;font-weight:600;background:rgba(34,197,94,.12);color:#16a34a}
.ddm-choice__desc{font-size:12px;color:var(--dsw-alias-label-secondary);line-height:1.45;margin-top:4px}

.ddm-row{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}
.ddm-row__copy{min-width:0;flex:1}
.ddm-row__title{font-size:13px;font-weight:600;line-height:1.35}
.ddm-seg{display:inline-flex;padding:3px;border-radius:9px;background:var(--dsw-alias-bg-skeleton);border:1px solid var(--dsw-alias-border-l1);flex:none}
.ddm-seg__btn{height:28px;padding:0 12px;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;font-weight:500;cursor:pointer;white-space:nowrap;transition:background-color .14s ease,color .14s ease,box-shadow .14s ease}
.ddm-seg__btn[data-active="true"]{background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);box-shadow:0 1px 2px rgba(15,23,42,.08)}
.ddm-seg__btn:disabled{opacity:.55;cursor:not-allowed}

.ddm-banner{padding:10px 12px;border-radius:9px;font-size:12px;line-height:1.5;background:var(--dsw-alias-bg-skeleton);color:var(--dsw-alias-label-secondary);margin-bottom:12px;display:flex;align-items:center;justify-content:space-between;gap:10px}
.ddm-banner--err{background:rgba(239,68,68,.1);color:#dc2626}
.ddm-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:14px;padding-top:4px}
.ddm-foot__status{font-size:12px;font-weight:500;min-height:20px;display:inline-flex;align-items:center;gap:6px}
.ddm-foot__status--ok{color:#16a34a}
.ddm-foot__status--err{color:#dc2626}
.ddm-foot__actions{display:flex;align-items:center;gap:8px;margin-left:auto}
.ddm-tip{margin-top:12px;font-size:11.5px;color:var(--dsw-alias-label-secondary);line-height:1.5;opacity:.85}

.ddm-pill-label{display:inline-flex;align-items:baseline;gap:6px;min-width:0;max-width:100%}
.ddm-pill-label__main{font-weight:500;color:var(--dsw-alias-label-primary);white-space:nowrap;flex:none}
.ddm-pill-label__sub{font-size:12.5px;font-weight:400;color:var(--dsw-alias-label-secondary);opacity:.78;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
`

    function installStyles() {
      const existing = document.getElementById('dsh-dual-mode-style')
      if (existing) return () => {}
      const style = document.createElement('style')
      style.id = 'dsh-dual-mode-style'
      style.textContent = CSS
      document.head.appendChild(style)
      return () => style.remove()
    }

    /* ---------------------------------------------------------------- *
     * SVG Icons
     * ---------------------------------------------------------------- */

    /**
     * Distinctive monochrome outline icon for Settings -> Dual-Mode nav item.
     * Depicts an Orchestrator node branching cleanly to a Worker node.
     */
    function DualModeNavIcon(props) {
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
        h('circle', { cx: 4.5, cy: 5, r: 2.3 }),
        h('rect', { x: 11.2, y: 10.7, width: 4.6, height: 4.6, rx: 1.2 }),
        h('path', { d: 'M6.8 5h3.2a2.5 2.5 0 0 1 2.5 2.5v3.2' }),
        h('path', { d: 'M4.5 7.3v3.2A2.5 2.5 0 0 0 7 13h4.2' }),
      )
    }

    function RefreshIcon(busy) {
      return h(
        'svg',
        {
          width: 13,
          height: 13,
          viewBox: '0 0 16 16',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.5,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          className: busy ? 'ddm-spin' : undefined,
          'aria-hidden': true,
        },
        h('path', { d: 'M13.5 8a5.5 5.5 0 1 1-1.45-3.72' }),
        h('path', { d: 'M13.5 2.75v2.75h-2.75' }),
      )
    }

    function SwapIcon() {
      return h(
        'svg',
        {
          width: 14,
          height: 14,
          viewBox: '0 0 16 16',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.5,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
        },
        h('path', { d: 'M3 5.5h10L10.5 3' }),
        h('path', { d: 'M13 10.5H3L5.5 13' }),
      )
    }

    function ChevronDownIcon() {
      return h(
        'svg',
        {
          width: 13,
          height: 13,
          viewBox: '0 0 16 16',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.6,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
        },
        h('path', { d: 'M4.25 6.25 8 10l3.75-3.75' }),
      )
    }

    /* ---------------------------------------------------------------- *
     * Composer Model Selector Rich Label
     * ---------------------------------------------------------------- */

    function makeModelLabel(ctx) {
      return function DualModeModelLabel({ provider, model, placement }) {
        const snap = useSyncExternalStore(subscribeStore, getStoreSnapshot)
        const [, forceLocale] = useState(0)

        useEffect(() => {
          if (typeof ctx.on !== 'function') return undefined
          const dispose = ctx.on('locale/change', () => forceLocale((n) => n + 1))
          return () => dispose()
        }, [])

        useEffect(() => {
          if (provider?.id === DUAL_MODE_PROVIDER && !snap.loaded && !snap.loading) {
            loadShared(ctx)
          }
        }, [provider?.id, snap.loaded, snap.loading])

        if (provider?.id !== DUAL_MODE_PROVIDER) {
          if (model?.badge) {
            const text = typeof model.badge.text === 'string'
              ? model.badge.text
              : (model.badge.text?.[isChinese(ctx) ? 'zh' : 'en'] || model.badge.text?.en || Object.values(model.badge.text || {})[0] || '')
            return h('span', null, model?.name || '', text ? ` (${text})` : '')
          }
          return h('span', null, model?.name || '')
        }

        const t = getCopy(ctx)
        const cfg = snap.config
        const plannerName = resolveFriendlyName(snap.groups, cfg.plannerProvider, cfg.plannerModel)
        const workerName = resolveFriendlyName(snap.groups, cfg.workerProvider, cfg.workerModel)
        const same = cfg.plannerProvider === cfg.workerProvider && cfg.plannerModel === cfg.workerModel
        const modeText = cfg.routingMode === 'auto-orchestrator' ? t.pillModeAuto : t.pillModePlan

        let summary = ''
        if (snap.loaded) {
          summary = same ? `${plannerName} · ${modeText}` : `${plannerName} → ${workerName}`
        } else if (placement !== 'trigger') {
          summary = modeText
        }

        return h(
          'span',
          { className: 'ddm-pill-label' },
          h('span', { className: 'ddm-pill-label__main' }, model?.name || 'Dual-Mode'),
          summary ? h('span', { className: 'ddm-pill-label__sub' }, summary) : null,
        )
      }
    }

    /* ---------------------------------------------------------------- *
     * Redesigned Settings Page
     * ---------------------------------------------------------------- */

    function makeSettingsTab(ctx) {
      return function DualModeSettingsTab() {
        const snap = useSyncExternalStore(subscribeStore, getStoreSnapshot)
        const [, forceLocale] = useState(0)
        const [draft, setDraft] = useState(snap.config)
        const [saving, setSaving] = useState(false)
        const [saveFeedback, setSaveFeedback] = useState(null)

        useEffect(() => {
          if (typeof ctx.on !== 'function') return undefined
          const dispose = ctx.on('locale/change', () => forceLocale((n) => n + 1))
          return () => dispose()
        }, [])

        useEffect(() => {
          loadShared(ctx)
        }, [])

        useEffect(() => {
          if (!saving) setDraft(snap.config)
        }, [snap.config, saving])

        const t = getCopy(ctx)
        const isDirty = !configsEqual(draft, snap.config)
        const isSameModel =
          draft.plannerProvider === draft.workerProvider && draft.plannerModel === draft.workerModel

        const catalogHas = useMemo(() => {
          const keys = new Set()
          for (const g of snap.groups) {
            for (const m of g.models || []) {
              keys.add(encodeSelection(g.id, m.id))
            }
          }
          return keys
        }, [snap.groups])

        const plannerDisplay = resolveFriendlyName(snap.groups, draft.plannerProvider, draft.plannerModel)
        const workerDisplay = resolveFriendlyName(snap.groups, draft.workerProvider, draft.workerModel)

        function renderModelSelect(id, provider, model, onChangePair) {
          const currentValue = encodeSelection(provider, model)
          const missingFromCatalog = provider && model && !catalogHas.has(currentValue)
          return h(
            'div',
            { className: 'ddm-select-wrap' },
            h(
              'select',
              {
                id,
                className: 'ddm-select',
                value: currentValue,
                disabled: !snap.writable || saving,
                onChange: (e) => {
                  const decoded = decodeSelection(e.target.value)
                  if (decoded) onChangePair(decoded.provider, decoded.model)
                },
              },
              missingFromCatalog
                ? h('option', { value: currentValue }, `${provider} / ${model}${t.customSuffix}`)
                : null,
              snap.groups.map((g) =>
                h(
                  'optgroup',
                  { key: g.id, label: g.name || g.id },
                  (g.models || []).map((m) =>
                    h(
                      'option',
                      { key: `${g.id}:${m.id}`, value: encodeSelection(g.id, m.id) },
                      m.name && m.name !== m.id ? `${m.name} (${m.id})` : m.id,
                    ),
                  ),
                ),
              ),
            ),
            h('span', { className: 'ddm-select-chev' }, h(ChevronDownIcon)),
          )
        }

        async function onSave() {
          setSaving(true)
          setSaveFeedback(null)
          try {
            const updated = await ctx.remote.settings.update(SETTINGS_NS, draft, snap.revision).then(unwrap)
            const nextCfg = normalizeConfig(updated?.value || draft)
            setStore({
              revision: updated?.revision !== undefined ? updated.revision : snap.revision,
              config: nextCfg,
            })
            setDraft(nextCfg)
            setSaveFeedback({ kind: 'ok', text: t.saved })
          } catch (err) {
            setSaveFeedback({ kind: 'err', text: `${t.saveFailed}: ${String(err?.message || err)}` })
          } finally {
            setSaving(false)
          }
        }

        function onSwap() {
          setSaveFeedback(null)
          setDraft((prev) => ({
            ...prev,
            plannerProvider: prev.workerProvider,
            plannerModel: prev.workerModel,
            workerProvider: prev.plannerProvider,
            workerModel: prev.plannerModel,
          }))
        }

        const showInitialLoading = snap.loading && !snap.loaded

        return h(
          'div',
          { className: 'ddm-root' },
          h(
            'div',
            { className: 'ddm-head' },
            h(
              'div',
              { className: 'ddm-head__copy' },
              h('h2', { className: 'ddm-title' }, t.title),
              h('p', { className: 'ddm-subtitle' }, t.subtitle),
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'ddm-btn',
                disabled: snap.loading || saving,
                onClick: () => loadShared(ctx),
              },
              RefreshIcon(snap.loading),
              h('span', null, snap.loading ? t.refreshing : t.refresh),
            ),
          ),
          showInitialLoading
            ? h('div', { className: 'ddm-banner' }, t.loading)
            : snap.error && !snap.loaded
              ? h(
                  'div',
                  { className: 'ddm-banner ddm-banner--err' },
                  h('span', null, `${t.loadError}: ${snap.error}`),
                  h(
                    'button',
                    { type: 'button', className: 'ddm-btn', onClick: () => loadShared(ctx) },
                    t.retry,
                  ),
                )
              : h(
                  React.Fragment,
                  null,
                  !snap.writable ? h('div', { className: 'ddm-banner ddm-banner--err' }, t.readonly) : null,
                  h(
                    'div',
                    { className: 'ddm-topo' },
                    h(
                      'div',
                      { className: 'ddm-topo__top' },
                      h('span', { className: 'ddm-topo__label' }, t.topoTitle),
                      h(
                        'span',
                        { className: 'ddm-tag' },
                        draft.routingMode === 'auto-orchestrator' ? t.modeTagAuto : t.modeTagPlan,
                      ),
                    ),
                    h(
                      'div',
                      { className: 'ddm-topo__flow' },
                      h(
                        'div',
                        { className: 'ddm-node', title: `${draft.plannerProvider}/${draft.plannerModel}` },
                        h('span', { className: 'ddm-node__role ddm-node__role--planner' }, t.plannerBadge),
                        h('span', { className: 'ddm-node__name' }, plannerDisplay),
                      ),
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'ddm-btn ddm-btn--icon',
                          title: t.swapTitle,
                          'aria-label': t.swapTitle,
                          disabled: !snap.writable || saving,
                          onClick: onSwap,
                        },
                        h(SwapIcon),
                      ),
                      h(
                        'div',
                        { className: 'ddm-node', title: `${draft.workerProvider}/${draft.workerModel}` },
                        h('span', { className: 'ddm-node__role ddm-node__role--worker' }, t.workerBadge),
                        h('span', { className: 'ddm-node__name' }, workerDisplay),
                      ),
                    ),
                    isSameModel
                      ? h(
                          'div',
                          { className: 'ddm-topo__note' },
                          h('span', { className: 'ddm-dot' }),
                          h('span', null, t.sameModelInline),
                        )
                      : null,
                  ),
                  h(
                    'div',
                    { className: 'ddm-card' },
                    h('h3', { className: 'ddm-card__title' }, t.roleSection),
                    h(
                      'div',
                      { className: 'ddm-grid2' },
                      h(
                        'div',
                        { className: 'ddm-field' },
                        h('label', { className: 'ddm-label', htmlFor: 'ddm-planner' }, t.plannerLabel),
                        renderModelSelect('ddm-planner', draft.plannerProvider, draft.plannerModel, (p, m) => {
                          setSaveFeedback(null)
                          setDraft((prev) => ({ ...prev, plannerProvider: p, plannerModel: m }))
                        }),
                        h('div', { className: 'ddm-hint' }, t.plannerHint),
                      ),
                      h(
                        'div',
                        { className: 'ddm-field' },
                        h('label', { className: 'ddm-label', htmlFor: 'ddm-worker' }, t.workerLabel),
                        renderModelSelect('ddm-worker', draft.workerProvider, draft.workerModel, (p, m) => {
                          setSaveFeedback(null)
                          setDraft((prev) => ({ ...prev, workerProvider: p, workerModel: m }))
                        }),
                        h('div', { className: 'ddm-hint' }, t.workerHint),
                      ),
                    ),
                  ),
                  h(
                    'div',
                    { className: 'ddm-card' },
                    h('h3', { className: 'ddm-card__title' }, t.strategySection),
                    h(
                      'div',
                      { className: 'ddm-grid2' },
                      h(
                        'label',
                        {
                          className: 'ddm-choice',
                          'data-selected': draft.routingMode === 'plan-mode' ? 'true' : 'false',
                        },
                        h('input', {
                          type: 'radio',
                          name: 'ddm-routing-mode',
                          className: 'ddm-choice__input',
                          checked: draft.routingMode === 'plan-mode',
                          disabled: !snap.writable || saving,
                          onChange: () => {
                            setSaveFeedback(null)
                            setDraft((prev) => ({ ...prev, routingMode: 'plan-mode' }))
                          },
                        }),
                        h('span', { className: 'ddm-radio', 'aria-hidden': true }),
                        h(
                          'div',
                          { className: 'ddm-choice__body' },
                          h(
                            'div',
                            { className: 'ddm-choice__head' },
                            h('span', { className: 'ddm-choice__title' }, t.planModeTitle),
                            h('span', { className: 'ddm-rec' }, t.recommended),
                          ),
                          h('div', { className: 'ddm-choice__desc' }, t.planModeDesc),
                        ),
                      ),
                      h(
                        'label',
                        {
                          className: 'ddm-choice',
                          'data-selected': draft.routingMode === 'auto-orchestrator' ? 'true' : 'false',
                        },
                        h('input', {
                          type: 'radio',
                          name: 'ddm-routing-mode',
                          className: 'ddm-choice__input',
                          checked: draft.routingMode === 'auto-orchestrator',
                          disabled: !snap.writable || saving,
                          onChange: () => {
                            setSaveFeedback(null)
                            setDraft((prev) => ({ ...prev, routingMode: 'auto-orchestrator' }))
                          },
                        }),
                        h('span', { className: 'ddm-radio', 'aria-hidden': true }),
                        h(
                          'div',
                          { className: 'ddm-choice__body' },
                          h(
                            'div',
                            { className: 'ddm-choice__head' },
                            h('span', { className: 'ddm-choice__title' }, t.autoModeTitle),
                          ),
                          h('div', { className: 'ddm-choice__desc' }, t.autoModeDesc),
                        ),
                      ),
                    ),
                  ),
                  h(
                    'div',
                    { className: 'ddm-card' },
                    h(
                      'div',
                      { className: 'ddm-row' },
                      h(
                        'div',
                        { className: 'ddm-row__copy' },
                        h('div', { className: 'ddm-row__title' }, t.auxSection),
                        h('div', { className: 'ddm-hint', style: { marginTop: '3px' } }, t.auxHint),
                      ),
                      h(
                        'div',
                        { className: 'ddm-seg', role: 'group', 'aria-label': t.auxSection },
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'ddm-seg__btn',
                            'data-active': draft.auxiliaryTarget === 'worker' ? 'true' : 'false',
                            disabled: !snap.writable || saving,
                            onClick: () => {
                              setSaveFeedback(null)
                              setDraft((prev) => ({ ...prev, auxiliaryTarget: 'worker' }))
                            },
                          },
                          t.auxWorker,
                        ),
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'ddm-seg__btn',
                            'data-active': draft.auxiliaryTarget === 'planner' ? 'true' : 'false',
                            disabled: !snap.writable || saving,
                            onClick: () => {
                              setSaveFeedback(null)
                              setDraft((prev) => ({ ...prev, auxiliaryTarget: 'planner' }))
                            },
                          },
                          t.auxPlanner,
                        ),
                      ),
                    ),
                  ),
                  h(
                    'div',
                    { className: 'ddm-foot' },
                    h(
                      'div',
                      {
                        className: saveFeedback
                          ? `ddm-foot__status ${saveFeedback.kind === 'ok' ? 'ddm-foot__status--ok' : 'ddm-foot__status--err'}`
                          : 'ddm-foot__status',
                      },
                      saveFeedback ? saveFeedback.text : null,
                    ),
                    h(
                      'div',
                      { className: 'ddm-foot__actions' },
                      isDirty
                        ? h(
                            'button',
                            {
                              type: 'button',
                              className: 'ddm-btn ddm-btn--ghost',
                              disabled: saving,
                              onClick: () => {
                                setSaveFeedback(null)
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
                          className: 'ddm-btn ddm-btn--primary',
                          disabled: !snap.writable || saving || !isDirty,
                          onClick: onSave,
                        },
                        saving ? t.saving : t.save,
                      ),
                    ),
                  ),
                  h('div', { className: 'ddm-tip' }, t.usageHint),
                ),
        )
      }
    }

    return {
      name: 'dsh-dual-mode',
      inject: ['slots', 'locale', 'remote', 'remote.settings'],

      apply(ctx) {
        ctx.effect(installStyles)

        const DualModeSettingsTab = makeSettingsTab(ctx)
        const DualModeModelLabel = makeModelLabel(ctx)

        ctx.slots.inject('settings.section', () =>
          ctx.slots.register(
            {
              name: 'settings.section',
              id: SETTINGS_NS,
              order: 25,
              label: () => getCopy(ctx).tabLabel,
            },
            DualModeSettingsTab,
          ),
        )

        ctx.slots.inject('settings.section.icon', () =>
          ctx.slots.register(
            {
              name: 'settings.section.icon',
              id: SETTINGS_NS,
            },
            DualModeNavIcon,
          ),
        )

        ctx.slots.inject('conversation.input.model.label', () =>
          ctx.slots.register(
            {
              name: 'conversation.input.model.label',
            },
            DualModeModelLabel,
          ),
        )

        if (typeof ctx.inject === 'function') {
          ctx.inject(['remote.models'], (child) => {
            const remoteModels = safeGet(child, 'remote.models')
            if (typeof remoteModels?.catalog === 'function') {
              catalogFetcher = () => remoteModels.catalog()
              loadShared(ctx)
            }
          })
          ctx.inject(['remote.session'], (child) => {
            const remoteSession = safeGet(child, 'remote.session')
            if (!catalogFetcher && typeof remoteSession?.modelCatalog === 'function') {
              catalogFetcher = () => remoteSession.modelCatalog()
              loadShared(ctx)
            }
          })
        }

        ctx.effect(() => {
          const disposers = []
          if (typeof ctx.remote?.$on === 'function') {
            try {
              disposers.push(ctx.remote.$on('settings/document-updated', () => loadShared(ctx)))
              disposers.push(ctx.remote.$on('llm/adapters-updated', () => loadShared(ctx)))
              disposers.push(ctx.remote.$on('llm/models-updated', () => loadShared(ctx)))
            } catch {
              /* pushed invalidations optional */
            }
          }
          return () => {
            for (const d of disposers) d?.()
          }
        })

        loadShared(ctx)
      },
    }
  },
})
