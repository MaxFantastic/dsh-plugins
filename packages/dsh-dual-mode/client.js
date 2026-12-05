/**
 * Dual-Mode browser settings UI for DeepSeek Harness.
 * - Registers Settings -> Dual-Mode tab using native DSH design tokens
 * - Reads live models from remote.session.modelCatalog() (filtering out dual-mode)
 * - Reads & saves live plugin settings via remote.settings.describe/update
 */
window.__ModuleLoader__.load({
  id: 'dsh-dual-mode',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useMemo, useState } = React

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
        subtitle: '在模型选择器中切到 Dual-Mode 时，自动按阶段把请求路由给「思考模型」与「工人模型」。不切到 Dual-Mode 时对其他模型零影响。',
        refresh: '刷新模型列表',
        loading: '正在读取模型目录与配置…',
        loadError: '加载失败',
        retry: '重试',
        readonly: '当前 profile 配置不可写（只读模式）。',
        roleSection: '模型角色分配',
        plannerLabel: '思考模型（Planner / Orchestrator）',
        plannerHint: '负责方案规划、只读调研、架构决策与卡壳复盘',
        workerLabel: '工人模型（Worker / Executor）',
        workerHint: '负责按方案写代码、改文件、执行命令与跑校验',
        swap: '互换思考 / 工人模型',
        sameModelNote: '当前思考与工人为同一模型（架构坑位已就绪，未来出现更强旗舰模型时可随时在此切换）。',
        customSuffix: '（当前配置，未在在线目录中）',
        strategySection: '阶段切换策略',
        planModeTitle: '原生 Plan Mode 联动（推荐）',
        planModeDesc: '开启 /plan 时由思考模型规划；批准计划退出 Plan Mode 后自动切给工人模型执行。零额外提示词注入，最稳定。',
        autoModeTitle: '自动两阶段交接（Auto-Orchestrator）',
        autoModeDesc: '每轮先由思考模型评估；简单问答直接作答，需要改文件时调用交接工具转给工人执行，遇阻自动退回思考模型。',
        auxSection: '辅助后台调用（标题生成 / 摘要 / 压缩）',
        auxWorker: '交给工人模型（更省、更快）',
        auxPlanner: '交给思考模型',
        save: '保存配置',
        saving: '保存中…',
        saved: '已保存并即时生效（无需重启）。',
        saveFailed: '保存失败',
        usageHint: '启用方式：在聊天输入框左下角模型选择器中选择 Dual-Mode；会话内可用 /dual 查看或手动切换当前阶段。',
      },
      en: {
        tabLabel: 'Dual-Mode',
        title: 'Dual-Mode Orchestration',
        subtitle: 'Routes requests between a Planner model and a Worker model when Dual-Mode is selected in the model picker. Zero overhead when using other models.',
        refresh: 'Refresh',
        loading: 'Loading model catalog & settings…',
        loadError: 'Failed to load',
        retry: 'Retry',
        readonly: 'This profile is currently read-only.',
        roleSection: 'Model Role Assignment',
        plannerLabel: 'Planner Model (Orchestrator)',
        plannerHint: 'Handles planning, read-only exploration, architecture decisions, and escalations',
        workerLabel: 'Worker Model (Executor)',
        workerHint: 'Handles code edits, command execution, and verification steps',
        swap: 'Swap Planner / Worker',
        sameModelNote: 'Planner and Worker currently point to the same model (placeholder slot ready whenever you want to split roles).',
        customSuffix: ' (configured, unlisted)',
        strategySection: 'Routing Strategy',
        planModeTitle: 'Native Plan Mode Sync (Recommended)',
        planModeDesc: 'Uses Planner while /plan is active, and switches to Worker after plan approval. Zero extra prompt injection.',
        autoModeTitle: 'Auto-Orchestrator Handoff',
        autoModeDesc: 'Starts every user turn on Planner, hands off coding tasks to Worker via tool call, and escalates back when blocked.',
        auxSection: 'Auxiliary Calls (Titles / Summaries / Compaction)',
        auxWorker: 'Route to Worker (faster & cheaper)',
        auxPlanner: 'Route to Planner',
        save: 'Save Settings',
        saving: 'Saving…',
        saved: 'Saved and applied live (no restart required).',
        saveFailed: 'Save failed',
        usageHint: 'Tip: Select Dual-Mode in the chat composer model picker, and use /dual in chat to inspect or toggle the active phase.',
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

    const CSS = `
.ddm-root{max-width:720px;padding:4px 0 28px;color:var(--dsw-alias-label-primary);font:inherit}
.ddm-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:16px}
.ddm-title{margin:0;font-size:17px;font-weight:650;line-height:1.3}
.ddm-subtitle{margin:5px 0 0;font-size:12.5px;line-height:1.5;color:var(--dsw-alias-label-secondary)}
.ddm-card{border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-base);padding:14px 16px;margin-bottom:14px}
.ddm-card__title{margin:0 0 12px;font-size:13.5px;font-weight:600;color:var(--dsw-alias-label-primary)}
.ddm-field{margin-bottom:12px}
.ddm-field:last-child{margin-bottom:0}
.ddm-label{display:block;font-size:12.5px;font-weight:500;margin-bottom:4px}
.ddm-hint{font-size:11.5px;color:var(--dsw-alias-label-secondary);line-height:1.45;margin-top:4px}
.ddm-select{width:100%;box-sizing:border-box;padding:7px 10px;border-radius:8px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;outline:none}
.ddm-select:focus{border-color:var(--dsw-alias-brand-primary)}
.ddm-actions-row{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:10px}
.ddm-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:6px 12px;border-radius:8px;border:1px solid var(--dsw-alias-border-l2);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;font-weight:500;cursor:pointer;transition:background-color .12s ease,border-color .12s ease}
.ddm-btn:hover:not(:disabled){background:var(--dsw-alias-bg-skeleton)}
.ddm-btn:disabled{opacity:.5;cursor:not-allowed}
.ddm-btn--primary{border-color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-brand-primary);color:#fff}
.ddm-btn--primary:hover:not(:disabled){opacity:.92;background:var(--dsw-alias-brand-primary)}
.ddm-banner{padding:9px 12px;border-radius:8px;font-size:12px;line-height:1.45;margin-top:10px;background:var(--dsw-alias-bg-skeleton);color:var(--dsw-alias-label-secondary)}
.ddm-banner--ok{background:rgba(34,197,94,.12);color:#16a34a}
.ddm-banner--err{background:rgba(239,68,68,.1);color:#dc2626}
.ddm-choices{display:grid;grid-template-columns:1fr;gap:8px}
.ddm-choice{display:flex;align-items:flex-start;gap:10px;padding:10px 12px;border-radius:10px;border:1px solid var(--dsw-alias-border-l1);cursor:pointer;transition:border-color .12s ease,background-color .12s ease}
.ddm-choice:hover{background:var(--dsw-alias-bg-skeleton)}
.ddm-choice[data-selected="true"]{border-color:var(--dsw-alias-brand-primary);background:rgba(77,107,254,.06)}
.ddm-choice input{margin-top:3px;accent-color:var(--dsw-alias-brand-primary)}
.ddm-choice__title{font-size:13px;font-weight:600;line-height:1.35}
.ddm-choice__desc{font-size:12px;color:var(--dsw-alias-label-secondary);line-height:1.45;margin-top:2px}
.ddm-foot{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:4px}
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

    function unwrap(res) {
      if (res && res.ok === true) return res.value
      const msg = res?.error ? `${res.error.code || 'ERROR'}: ${res.error.message || 'Unknown error'}` : 'Remote call failed'
      throw new Error(msg)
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

    function makeSettingsTab(ctx) {
      return function DualModeSettingsTab() {
        const [, forceLocale] = useState(0)
        const [loading, setLoading] = useState(true)
        const [loadError, setLoadError] = useState(null)
        const [groups, setGroups] = useState([])
        const [writable, setWritable] = useState(true)
        const [revision, setRevision] = useState(undefined)
        const [form, setForm] = useState(DEFAULTS)
        const [saving, setSaving] = useState(false)
        const [saveFeedback, setSaveFeedback] = useState(null)

        useEffect(() => {
          if (typeof ctx.on !== 'function') return undefined
          const dispose = ctx.on('locale/change', () => forceLocale((n) => n + 1))
          return () => dispose()
        }, [])

        const loadAll = useCallback(async () => {
          setLoading(true)
          setLoadError(null)
          setSaveFeedback(null)
          try {
            const [catalogRes, settingsRes] = await Promise.all([
              ctx.remote.session.modelCatalog().then(unwrap),
              ctx.remote.settings.describe().then(unwrap),
            ])
            const filteredGroups = (catalogRes?.groups || []).filter((g) => g?.id && g.id !== DUAL_MODE_PROVIDER)
            setGroups(filteredGroups)
            setWritable(settingsRes?.writable !== false)
            const nsEntry = (settingsRes?.namespaces || []).find((n) => n?.ns === SETTINGS_NS)
            setRevision(nsEntry?.revision)
            setForm(normalizeConfig(nsEntry?.value))
          } catch (err) {
            setLoadError(String(err?.message || err))
          } finally {
            setLoading(false)
          }
        }, [])

        useEffect(() => {
          loadAll()
        }, [loadAll])

        const t = getCopy(ctx)

        const catalogHas = useMemo(() => {
          const keys = new Set()
          for (const g of groups) {
            for (const m of g.models || []) {
              keys.add(encodeSelection(g.id, m.id))
            }
          }
          return keys
        }, [groups])

        function renderModelSelect(id, provider, model, onChangePair) {
          const currentValue = encodeSelection(provider, model)
          const missingFromCatalog = provider && model && !catalogHas.has(currentValue)
          return h(
            'select',
            {
              id,
              className: 'ddm-select',
              value: currentValue,
              disabled: !writable || saving,
              onChange: (e) => {
                const decoded = decodeSelection(e.target.value)
                if (decoded) onChangePair(decoded.provider, decoded.model)
              },
            },
            missingFromCatalog
              ? h('option', { value: currentValue }, `${provider} / ${model}${t.customSuffix}`)
              : null,
            groups.map((g) =>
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
          )
        }

        async function onSave() {
          setSaving(true)
          setSaveFeedback(null)
          try {
            const updated = await ctx.remote.settings.update(SETTINGS_NS, form, revision).then(unwrap)
            if (updated?.revision !== undefined) setRevision(updated.revision)
            if (updated?.value) setForm(normalizeConfig(updated.value))
            setSaveFeedback({ kind: 'ok', text: t.saved })
          } catch (err) {
            setSaveFeedback({ kind: 'err', text: `${t.saveFailed}: ${String(err?.message || err)}` })
          } finally {
            setSaving(false)
          }
        }

        function onSwap() {
          setSaveFeedback(null)
          setForm((prev) => ({
            ...prev,
            plannerProvider: prev.workerProvider,
            plannerModel: prev.workerModel,
            workerProvider: prev.plannerProvider,
            workerModel: prev.plannerModel,
          }))
        }

        const isSameModel =
          form.plannerProvider === form.workerProvider && form.plannerModel === form.workerModel

        return h(
          'div',
          { className: 'ddm-root' },
          h(
            'div',
            { className: 'ddm-head' },
            h(
              'div',
              null,
              h('h2', { className: 'ddm-title' }, t.title),
              h('p', { className: 'ddm-subtitle' }, t.subtitle),
            ),
            h(
              'button',
              { type: 'button', className: 'ddm-btn', disabled: loading || saving, onClick: loadAll },
              t.refresh,
            ),
          ),
          loading
            ? h('div', { className: 'ddm-banner' }, t.loading)
            : loadError
              ? h(
                  'div',
                  { className: 'ddm-banner ddm-banner--err' },
                  `${t.loadError}: ${loadError} `,
                  h('button', { type: 'button', className: 'ddm-btn', onClick: loadAll }, t.retry),
                )
              : h(
                  React.Fragment,
                  null,
                  !writable ? h('div', { className: 'ddm-banner ddm-banner--err' }, t.readonly) : null,
                  h(
                    'div',
                    { className: 'ddm-card' },
                    h('h3', { className: 'ddm-card__title' }, t.roleSection),
                    h(
                      'div',
                      { className: 'ddm-field' },
                      h('label', { className: 'ddm-label', htmlFor: 'ddm-planner' }, t.plannerLabel),
                      renderModelSelect('ddm-planner', form.plannerProvider, form.plannerModel, (p, m) => {
                        setSaveFeedback(null)
                        setForm((prev) => ({ ...prev, plannerProvider: p, plannerModel: m }))
                      }),
                      h('div', { className: 'ddm-hint' }, t.plannerHint),
                    ),
                    h(
                      'div',
                      { className: 'ddm-field' },
                      h('label', { className: 'ddm-label', htmlFor: 'ddm-worker' }, t.workerLabel),
                      renderModelSelect('ddm-worker', form.workerProvider, form.workerModel, (p, m) => {
                        setSaveFeedback(null)
                        setForm((prev) => ({ ...prev, workerProvider: p, workerModel: m }))
                      }),
                      h('div', { className: 'ddm-hint' }, t.workerHint),
                    ),
                    h(
                      'div',
                      { className: 'ddm-actions-row' },
                      h(
                        'button',
                        { type: 'button', className: 'ddm-btn', disabled: !writable || saving, onClick: onSwap },
                        t.swap,
                      ),
                    ),
                    isSameModel ? h('div', { className: 'ddm-banner' }, t.sameModelNote) : null,
                  ),
                  h(
                    'div',
                    { className: 'ddm-card' },
                    h('h3', { className: 'ddm-card__title' }, t.strategySection),
                    h(
                      'div',
                      { className: 'ddm-choices' },
                      h(
                        'label',
                        { className: 'ddm-choice', 'data-selected': form.routingMode === 'plan-mode' ? 'true' : 'false' },
                        h('input', {
                          type: 'radio',
                          name: 'ddm-routing-mode',
                          checked: form.routingMode === 'plan-mode',
                          disabled: !writable || saving,
                          onChange: () => {
                            setSaveFeedback(null)
                            setForm((prev) => ({ ...prev, routingMode: 'plan-mode' }))
                          },
                        }),
                        h(
                          'div',
                          null,
                          h('div', { className: 'ddm-choice__title' }, t.planModeTitle),
                          h('div', { className: 'ddm-choice__desc' }, t.planModeDesc),
                        ),
                      ),
                      h(
                        'label',
                        {
                          className: 'ddm-choice',
                          'data-selected': form.routingMode === 'auto-orchestrator' ? 'true' : 'false',
                        },
                        h('input', {
                          type: 'radio',
                          name: 'ddm-routing-mode',
                          checked: form.routingMode === 'auto-orchestrator',
                          disabled: !writable || saving,
                          onChange: () => {
                            setSaveFeedback(null)
                            setForm((prev) => ({ ...prev, routingMode: 'auto-orchestrator' }))
                          },
                        }),
                        h(
                          'div',
                          null,
                          h('div', { className: 'ddm-choice__title' }, t.autoModeTitle),
                          h('div', { className: 'ddm-choice__desc' }, t.autoModeDesc),
                        ),
                      ),
                    ),
                  ),
                  h(
                    'div',
                    { className: 'ddm-card' },
                    h('h3', { className: 'ddm-card__title' }, t.auxSection),
                    h(
                      'select',
                      {
                        className: 'ddm-select',
                        value: form.auxiliaryTarget,
                        disabled: !writable || saving,
                        onChange: (e) => {
                          setSaveFeedback(null)
                          const next = e.target.value === 'planner' ? 'planner' : 'worker'
                          setForm((prev) => ({ ...prev, auxiliaryTarget: next }))
                        },
                      },
                      h('option', { value: 'worker' }, t.auxWorker),
                      h('option', { value: 'planner' }, t.auxPlanner),
                    ),
                  ),
                  h(
                    'div',
                    { className: 'ddm-foot' },
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'ddm-btn ddm-btn--primary',
                        disabled: !writable || saving,
                        onClick: onSave,
                      },
                      saving ? t.saving : t.save,
                    ),
                    saveFeedback
                      ? h(
                          'span',
                          {
                            className: `ddm-banner ${saveFeedback.kind === 'ok' ? 'ddm-banner--ok' : 'ddm-banner--err'}`,
                            style: { marginTop: 0 },
                          },
                          saveFeedback.text,
                        )
                      : null,
                  ),
                  h('div', { className: 'ddm-banner' }, t.usageHint),
                ),
        )
      }
    }

    return {
      name: 'dsh-dual-mode',
      inject: ['slots', 'locale', 'remote', 'remote.session', 'remote.settings'],

      apply(ctx) {
        ctx.effect(installStyles)
        if (!ctx?.remote?.session || !ctx?.remote?.settings) return

        const DualModeSettingsTab = makeSettingsTab(ctx)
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
      },
    }
  },
})
