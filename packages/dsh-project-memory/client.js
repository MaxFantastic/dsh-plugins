/**
 * Browser UI for dsh-project-memory:
 * - `settings.section.icon`: crisp monochrome stacked memory layers icon
 * - `settings.section`: visual memory manager, Markdown budget meter, scope/category filters, inline editor
 */
window.__ModuleLoader__.load({
  id: 'dsh-project-memory',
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

    const SETTINGS_NS = 'project-memory'
    const CATEGORIES = ['architecture', 'pitfalls', 'preferences', 'decisions']

    const DEFAULTS = {
      enabled: true,
      syncMarkdownFile: true,
      allowAgentTool: true,
      maxEntriesPerProject: 40,
      maxInjectedEntries: 25,
      maxInjectedChars: 4000,
      entriesJson: '[]',
    }

    const COPY = {
      zh: {
        tabLabel: '项目记忆',
        title: 'Project Memory 项目与偏好记忆',
        subtitle: '透明可编辑的跨会话记忆系统。支持工作区隔离、.dsh/memory.md 双向可读镜像、/remember 快捷指令与严格的字符预算控制。',
        refresh: '刷新',
        refreshing: '刷新中…',
        loadError: '读取失败',
        retry: '重试',
        readonly: '当前 profile 配置不可写（只读模式）。',
        budgetTitle: '当前注入预算估算',
        budgetEntries: '条启用记忆',
        budgetChars: '字符估算',
        switchesTitle: '记忆与同步设置',
        masterLabel: '启用持久化项目记忆注入',
        masterDesc: '仅在当前工作区或全局存在激活记忆时注入系统上下文；无记忆时保持零提示词开销。',
        syncMdLabel: '镜像写入工作区 .dsh/memory.md',
        syncMdDesc: '自动把项目记忆同步为可读的 Markdown 文件（只在该项目有记忆时创建，可纳入 Git 共享）。',
        agentToolLabel: '允许模型主动调用 project_memory 工具',
        agentToolDesc: '关闭后仅由你通过 /remember 或本页面手动维护记忆。',
        maxEntriesLabel: '单次注入条数上限',
        maxCharsLabel: '单次注入字符上限',
        composerTitle: '快速新增记忆',
        scopeGlobal: '全局偏好（Global）',
        scopeProjectPlaceholder: '自定义工作区绝对路径（留空则存为全局）',
        contentPlaceholder: '写一条简明约定或避坑提示，例如：Windows PowerShell 5.1 禁用 && 链接命令',
        addBtn: '添加记忆',
        filterAllScope: '全部范围',
        filterAllCat: '全部分类',
        catarchitecture: '架构约定',
        catpitfalls: '踩坑避雷',
        catpreferences: '编码偏好',
        catdecisions: '关键决策',
        emptyList: '当前筛选条件下暂无记忆条目。可以在上方添加，或在会话中运行 /remember <内容>。',
        pauseTitle: '暂停注入',
        enableTitle: '启用注入',
        deleteTitle: '删除',
        reset: '撤销改动',
        save: '保存配置',
        saving: '保存中…',
        saved: '已保存并即时生效',
        saveFailed: '保存失败',
        tip: '会话快捷命令：/remember <内容>、/remember pitfall: <内容>、/remember global <内容>、/remember list、/remember forget <关键词>、/remember export。',
      },
      en: {
        tabLabel: 'Project Memory',
        title: 'Project Memory & Preferences',
        subtitle: 'Transparent, Markdown-backed cross-session memory with workspace isolation, .dsh/memory.md mirroring, /remember, and strict prompt budgets.',
        refresh: 'Refresh',
        refreshing: 'Refreshing…',
        loadError: 'Failed to load',
        retry: 'Retry',
        readonly: 'This profile is currently read-only.',
        budgetTitle: 'Prompt Injection Budget',
        budgetEntries: 'active notes',
        budgetChars: 'chars est.',
        switchesTitle: 'Memory & Sync Settings',
        masterLabel: 'Enable persistent memory injection',
        masterDesc: 'Injects concise memory only when active entries apply to the workspace or global scope (zero overhead when empty).',
        syncMdLabel: 'Mirror workspace notes to .dsh/memory.md',
        syncMdDesc: 'Maintains a readable Markdown file in each active workspace (never created in empty workspaces).',
        agentToolLabel: 'Allow model to call project_memory tool',
        agentToolDesc: 'Disable to curate memories strictly via /remember or this Settings UI.',
        maxEntriesLabel: 'Max injected entries',
        maxCharsLabel: 'Max injected chars',
        composerTitle: 'Add Memory Note',
        scopeGlobal: 'Global Preferences',
        scopeProjectPlaceholder: 'Workspace root path (optional; leave Global if unsure)',
        contentPlaceholder: 'Add a concise convention or pitfall, e.g. Always run node --test before pushing tags',
        addBtn: 'Add Note',
        filterAllScope: 'All Scopes',
        filterAllCat: 'All Categories',
        catarchitecture: 'Architecture',
        catpitfalls: 'Pitfalls',
        catpreferences: 'Preferences',
        catdecisions: 'Decisions',
        emptyList: 'No memory notes match the current filter. Add one above or run /remember <note> in chat.',
        pauseTitle: 'Pause injection',
        enableTitle: 'Enable injection',
        deleteTitle: 'Delete',
        reset: 'Reset',
        save: 'Save Settings',
        saving: 'Saving…',
        saved: 'Saved & applied live',
        saveFailed: 'Save failed',
        tip: 'Slash commands: /remember <note>, /remember pitfall: <note>, /remember global <note>, /remember list, /remember forget <query>, /remember export.',
      },
    }

    function activeLocale(ctx) {
      const snapshot = ctx?.locale?.getLocale?.()
      return typeof snapshot?.active === 'string' ? snapshot.active : ''
    }

    function getCopy(ctx) {
      return activeLocale(ctx).toLowerCase().startsWith('zh') ? COPY.zh : COPY.en
    }

    function safeParseEntries(jsonStr) {
      try {
        const arr = JSON.parse(String(jsonStr || '[]'))
        if (!Array.isArray(arr)) return []
        return arr
          .filter((item) => item && typeof item === 'object' && String(item.content || '').trim())
          .map((item) => ({
            id: String(item.id || `mem_${Math.random().toString(36).slice(2, 10)}`),
            scope: String(item.scope || 'global'),
            category: CATEGORIES.includes(item.category) ? item.category : 'preferences',
            content: String(item.content).trim(),
            enabled: item.enabled !== false,
            createdAt: item.createdAt || new Date().toISOString(),
            updatedAt: item.updatedAt || new Date().toISOString(),
          }))
      } catch {
        return []
      }
    }

    function normalizeConfig(value) {
      const raw = value && typeof value === 'object' ? value : {}
      return {
        enabled: raw.enabled !== undefined ? Boolean(raw.enabled) : DEFAULTS.enabled,
        syncMarkdownFile: raw.syncMarkdownFile !== undefined ? Boolean(raw.syncMarkdownFile) : DEFAULTS.syncMarkdownFile,
        allowAgentTool: raw.allowAgentTool !== undefined ? Boolean(raw.allowAgentTool) : DEFAULTS.allowAgentTool,
        maxEntriesPerProject: Math.max(5, Number(raw.maxEntriesPerProject) || DEFAULTS.maxEntriesPerProject),
        maxInjectedEntries: Math.max(1, Number(raw.maxInjectedEntries) || DEFAULTS.maxInjectedEntries),
        maxInjectedChars: Math.max(200, Number(raw.maxInjectedChars) || DEFAULTS.maxInjectedChars),
        entriesJson: typeof raw.entriesJson === 'string' ? raw.entriesJson : '[]',
      }
    }

    function configsEqual(a, b) {
      return (
        a.enabled === b.enabled
        && a.syncMarkdownFile === b.syncMarkdownFile
        && a.allowAgentTool === b.allowAgentTool
        && a.maxEntriesPerProject === b.maxEntriesPerProject
        && a.maxInjectedEntries === b.maxInjectedEntries
        && a.maxInjectedChars === b.maxInjectedChars
        && a.entriesJson === b.entriesJson
      )
    }

    function baseScopeName(scope) {
      if (!scope || scope === 'global') return 'Global'
      const clean = String(scope).replace(/\\/g, '/').replace(/\/+$/, '')
      const idx = clean.lastIndexOf('/')
      return idx >= 0 ? clean.slice(idx + 1) || clean : clean
    }

    function unwrap(res) {
      if (res && res.ok === true) return res.value
      const msg = res?.error ? `${res.error.code || 'ERROR'}: ${res.error.message || 'Unknown error'}` : 'Remote call failed'
      throw new Error(msg)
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
.dpm-root{max-width:740px;padding:4px 0 32px;color:var(--dsw-alias-label-primary);font:inherit}
.dpm-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;margin-bottom:16px}
.dpm-head__copy{min-width:0;flex:1}
.dpm-title{margin:0;font-size:18px;font-weight:650;letter-spacing:-.015em;line-height:1.3}
.dpm-subtitle{margin:5px 0 0;font-size:12.5px;line-height:1.55;color:var(--dsw-alias-label-secondary)}
.dpm-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:32px;padding:0 12px;border-radius:8px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;font-weight:500;line-height:1;white-space:nowrap;flex-shrink:0;cursor:pointer;transition:background-color .14s ease,border-color .14s ease,opacity .14s ease}
.dpm-btn:hover:not(:disabled){background:var(--dsw-alias-bg-skeleton)}
.dpm-btn:disabled{opacity:.48;cursor:not-allowed}
.dpm-btn--primary{border-color:var(--dsw-alias-brand-primary,#4d6bfe);background:var(--dsw-alias-brand-primary,#4d6bfe);color:#fff;padding:0 16px}
.dpm-btn--ghost{border-color:transparent;background:transparent;color:var(--dsw-alias-label-secondary)}
.dpm-btn--sm{height:27px;padding:0 10px;font-size:11.5px;border-radius:7px}
.dpm-btn--danger{color:#dc2626;border-color:rgba(220,38,38,.25)}
.dpm-card{border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-base);padding:15px 16px;margin-bottom:12px}
.dpm-card__title{margin:0 0 11px;font-size:13.5px;font-weight:600;color:var(--dsw-alias-label-primary)}
.dpm-meter-top{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:12px;margin-bottom:8px}
.dpm-meter-bar{height:7px;border-radius:999px;background:var(--dsw-alias-bg-skeleton);overflow:hidden}
.dpm-meter-fill{height:100%;border-radius:999px;background:var(--dsw-alias-brand-primary,#4d6bfe);transition:width .2s ease}
.dpm-switch-row{display:flex;align-items:flex-start;justify-content:space-between;gap:14px;padding:8px 0}
.dpm-switch-row+.dpm-switch-row{border-top:1px solid var(--dsw-alias-border-l1)}
.dpm-switch-row__copy{min-width:0;flex:1}
.dpm-switch-row__title{font-size:13px;font-weight:550;line-height:1.35}
.dpm-switch-row__desc{margin-top:3px;font-size:11.5px;line-height:1.45;color:var(--dsw-alias-label-secondary)}
.dpm-toggle{position:relative;width:38px;height:22px;border-radius:999px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-skeleton);padding:0;cursor:pointer;flex:none;transition:background-color .16s ease,border-color .16s ease}
.dpm-toggle[data-checked="true"]{background:var(--dsw-alias-brand-primary,#4d6bfe);border-color:var(--dsw-alias-brand-primary,#4d6bfe)}
.dpm-toggle__thumb{position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.18);transition:transform .16s ease}
.dpm-toggle[data-checked="true"] .dpm-toggle__thumb{transform:translateX(16px)}
.dpm-toggle:disabled{opacity:.5;cursor:not-allowed}
.dpm-grid2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
@media (max-width:560px){.dpm-grid2{grid-template-columns:1fr}}
.dpm-label{display:block;font-size:12px;font-weight:550;margin-bottom:5px;color:var(--dsw-alias-label-primary)}
.dpm-input,.dpm-select{width:100%;height:34px;box-sizing:border-box;padding:0 10px;border-radius:8px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;outline:none}
.dpm-input:focus,.dpm-select:focus{border-color:var(--dsw-alias-brand-primary,#4d6bfe);box-shadow:0 0 0 2px rgba(77,107,254,.15)}
.dpm-composer{display:flex;flex-direction:column;gap:8px}
.dpm-composer__row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.dpm-tabs{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:10px}
.dpm-tab{height:27px;padding:0 10px;border-radius:999px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-skeleton);color:var(--dsw-alias-label-secondary);font:inherit;font-size:11.5px;font-weight:500;cursor:pointer;white-space:nowrap}
.dpm-tab[data-active="true"]{background:rgba(77,107,254,.12);border-color:var(--dsw-alias-brand-primary,#4d6bfe);color:var(--dsw-alias-brand-primary,#4d6bfe);font-weight:600}
.dpm-item{display:flex;flex-direction:column;gap:8px;padding:11px 12px;border-radius:10px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-skeleton);margin-bottom:8px}
.dpm-item[data-paused="true"]{opacity:.6}
.dpm-item__meta{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.dpm-item__tags{display:flex;align-items:center;gap:6px;min-width:0;flex-wrap:wrap}
.dpm-cat{padding:2px 7px;border-radius:6px;font-size:11px;font-weight:600;background:rgba(77,107,254,.12);color:var(--dsw-alias-brand-primary,#4d6bfe);white-space:nowrap}
.dpm-cat--pitfalls{background:rgba(245,158,11,.14);color:#d97706}
.dpm-cat--preferences{background:rgba(34,197,94,.12);color:#16a34a}
.dpm-cat--decisions{background:rgba(168,85,247,.14);color:#9333ea}
.dpm-scope{padding:2px 7px;border-radius:6px;font-size:11px;background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-secondary);white-space:nowrap}
.dpm-item__actions{display:flex;align-items:center;gap:6px;flex:none}
.dpm-empty{padding:20px;text-align:center;font-size:12.5px;color:var(--dsw-alias-label-secondary);border:1px dashed var(--dsw-alias-border-l2);border-radius:10px}
.dpm-banner{padding:10px 12px;border-radius:9px;font-size:12px;background:var(--dsw-alias-bg-skeleton);color:var(--dsw-alias-label-secondary);margin-bottom:12px;display:flex;align-items:center;justify-content:space-between;gap:10px}
.dpm-banner--err{background:rgba(239,68,68,.1);color:#dc2626}
.dpm-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:14px}
.dpm-foot__status{font-size:12px;font-weight:500;min-height:20px}
.dpm-foot__status--ok{color:#16a34a}
.dpm-foot__status--err{color:#dc2626}
.dpm-foot__actions{display:flex;align-items:center;gap:8px;margin-left:auto}
.dpm-tip{margin-top:10px;font-size:11.5px;color:var(--dsw-alias-label-secondary);opacity:.86}
`

    function installStyles() {
      const existing = document.getElementById('dsh-project-memory-style')
      if (existing) return () => {}
      const style = document.createElement('style')
      style.id = 'dsh-project-memory-style'
      style.textContent = CSS
      document.head.appendChild(style)
      return () => style.remove()
    }

    /**
     * Distinctive monochrome outline icon: stacked knowledge layers with anchor pin.
     */
    function ProjectMemoryNavIcon(props) {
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
        h('path', { d: 'M9 2.5 15.2 5.7 9 8.9 2.8 5.7 9 2.5Z' }),
        h('path', { d: 'M2.8 9.2 9 12.4l6.2-3.2' }),
        h('path', { d: 'M2.8 12.6 9 15.8l6.2-3.2' }),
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
          className: 'dpm-toggle',
          onClick: () => onChange(!checked),
        },
        h('span', { className: 'dpm-toggle__thumb' }),
      )
    }

    function makeSettingsTab(ctx) {
      return function ProjectMemorySettingsTab() {
        const snap = useSyncExternalStore(subscribeStore, getStoreSnapshot)
        const [draft, setDraft] = useState(snap.config)
        const [saving, setSaving] = useState(false)
        const [feedback, setFeedback] = useState(null)

        const [scopeFilter, setScopeFilter] = useState('all')
        const [catFilter, setCatFilter] = useState('all')
        const [newScopeMode, setNewScopeMode] = useState('global')
        const [newCustomPath, setNewCustomPath] = useState('')
        const [newCategory, setNewCategory] = useState('preferences')
        const [newContent, setNewContent] = useState('')

        const t = getCopy(ctx)

        useEffect(() => {
          if (!snap.loaded && !snap.loading) loadSettings(ctx)
        }, [])

        useEffect(() => {
          setDraft(snap.config)
        }, [snap.config])

        const entries = useMemo(() => safeParseEntries(draft.entriesJson), [draft.entriesJson])
        const uniqueScopes = useMemo(() => {
          const seen = new Set()
          const out = []
          for (const e of entries) {
            if (!seen.has(e.scope)) {
              seen.add(e.scope)
              out.push(e.scope)
            }
          }
          return out.sort((a, b) => (a === 'global' ? -1 : b === 'global' ? 1 : a.localeCompare(b)))
        }, [entries])

        const filteredEntries = useMemo(() => {
          return entries.filter((e) => {
            if (scopeFilter !== 'all' && e.scope !== scopeFilter) return false
            if (catFilter !== 'all' && e.category !== catFilter) return false
            return true
          })
        }, [entries, scopeFilter, catFilter])

        const activeBudget = useMemo(() => {
          const enabled = entries.filter((e) => e.enabled)
          const capped = enabled.slice(0, draft.maxInjectedEntries)
          const chars = capped.reduce((sum, e) => sum + e.content.length + 24, 140)
          return {
            enabledCount: enabled.length,
            chars: enabled.length === 0 ? 0 : Math.min(chars, draft.maxInjectedChars),
            pct: enabled.length === 0 ? 0 : Math.min(100, Math.round((chars / draft.maxInjectedChars) * 100)),
          }
        }, [entries, draft.maxInjectedEntries, draft.maxInjectedChars])

        const isDirty = useMemo(() => !configsEqual(draft, snap.config), [draft, snap.config])

        const updateEntries = (nextList) => {
          setFeedback(null)
          setDraft((prev) => ({ ...prev, entriesJson: JSON.stringify(nextList) }))
        }

        const onAdd = () => {
          const text = newContent.trim()
          if (!text) return
          const targetScope = newScopeMode === 'custom' && newCustomPath.trim() ? newCustomPath.trim() : 'global'
          const nowIso = new Date().toISOString()
          const item = {
            id: `mem_${Math.random().toString(16).slice(2, 10)}`,
            scope: targetScope,
            category: newCategory,
            content: text,
            enabled: true,
            createdAt: nowIso,
            updatedAt: nowIso,
          }
          updateEntries([...entries, item])
          setNewContent('')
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

        return h(
          'div',
          { className: 'dpm-root' },
          h(
            'div',
            { className: 'dpm-head' },
            h(
              'div',
              { className: 'dpm-head__copy' },
              h('h2', { className: 'dpm-title' }, t.title),
              h('p', { className: 'dpm-subtitle' }, t.subtitle),
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'dpm-btn',
                disabled: snap.loading,
                onClick: () => loadSettings(ctx),
              },
              snap.loading ? t.refreshing : t.refresh,
            ),
          ),

          !snap.writable ? h('div', { className: 'dpm-banner' }, t.readonly) : null,
          snap.error
            ? h(
                'div',
                { className: 'dpm-banner dpm-banner--err' },
                h('span', null, `${t.loadError}: ${snap.error}`),
                h('button', { type: 'button', className: 'dpm-btn dpm-btn--sm', onClick: () => loadSettings(ctx) }, t.retry),
              )
            : null,

          h(
            'div',
            { className: 'dpm-card' },
            h(
              'div',
              { className: 'dpm-meter-top' },
              h('span', { style: { fontWeight: 600 } }, t.budgetTitle),
              h(
                'span',
                { style: { color: 'var(--dsw-alias-label-secondary)' } },
                `${activeBudget.enabledCount} / ${draft.maxInjectedEntries} ${t.budgetEntries} · ${activeBudget.chars} / ${draft.maxInjectedChars} ${t.budgetChars}`,
              ),
            ),
            h('div', { className: 'dpm-meter-bar' }, h('div', { className: 'dpm-meter-fill', style: { width: `${activeBudget.pct}%` } })),
          ),

          h(
            'div',
            { className: 'dpm-card' },
            h('h3', { className: 'dpm-card__title' }, t.switchesTitle),
            h(
              'div',
              { className: 'dpm-switch-row', style: { paddingTop: 0 } },
              h(
                'div',
                { className: 'dpm-switch-row__copy' },
                h('div', { className: 'dpm-switch-row__title' }, t.masterLabel),
                h('div', { className: 'dpm-switch-row__desc' }, t.masterDesc),
              ),
              h(Toggle, {
                checked: draft.enabled,
                disabled: !snap.writable || saving,
                onChange: (val) => {
                  setFeedback(null)
                  setDraft((p) => ({ ...p, enabled: val }))
                },
              }),
            ),
            h(
              'div',
              { className: 'dpm-switch-row' },
              h(
                'div',
                { className: 'dpm-switch-row__copy' },
                h('div', { className: 'dpm-switch-row__title' }, t.syncMdLabel),
                h('div', { className: 'dpm-switch-row__desc' }, t.syncMdDesc),
              ),
              h(Toggle, {
                checked: draft.syncMarkdownFile,
                disabled: !snap.writable || saving,
                onChange: (val) => {
                  setFeedback(null)
                  setDraft((p) => ({ ...p, syncMarkdownFile: val }))
                },
              }),
            ),
            h(
              'div',
              { className: 'dpm-switch-row' },
              h(
                'div',
                { className: 'dpm-switch-row__copy' },
                h('div', { className: 'dpm-switch-row__title' }, t.agentToolLabel),
                h('div', { className: 'dpm-switch-row__desc' }, t.agentToolDesc),
              ),
              h(Toggle, {
                checked: draft.allowAgentTool,
                disabled: !snap.writable || saving,
                onChange: (val) => {
                  setFeedback(null)
                  setDraft((p) => ({ ...p, allowAgentTool: val }))
                },
              }),
            ),
            h(
              'div',
              { className: 'dpm-grid2', style: { paddingTop: 10, borderTop: '1px solid var(--dsw-alias-border-l1)' } },
              h(
                'div',
                null,
                h('label', { className: 'dpm-label' }, t.maxEntriesLabel),
                h('input', {
                  type: 'number',
                  min: 1,
                  max: 100,
                  className: 'dpm-input',
                  disabled: !snap.writable || saving,
                  value: draft.maxInjectedEntries,
                  onChange: (e) => {
                    setFeedback(null)
                    setDraft((p) => ({ ...p, maxInjectedEntries: Math.max(1, Number(e.target.value) || 25) }))
                  },
                }),
              ),
              h(
                'div',
                null,
                h('label', { className: 'dpm-label' }, t.maxCharsLabel),
                h('input', {
                  type: 'number',
                  min: 200,
                  max: 16000,
                  step: 200,
                  className: 'dpm-input',
                  disabled: !snap.writable || saving,
                  value: draft.maxInjectedChars,
                  onChange: (e) => {
                    setFeedback(null)
                    setDraft((p) => ({ ...p, maxInjectedChars: Math.max(200, Number(e.target.value) || 4000) }))
                  },
                }),
              ),
            ),
          ),

          h(
            'div',
            { className: 'dpm-card' },
            h('h3', { className: 'dpm-card__title' }, t.composerTitle),
            h(
              'div',
              { className: 'dpm-composer' },
              h(
                'div',
                { className: 'dpm-composer__row' },
                h(
                  'select',
                  {
                    className: 'dpm-select',
                    style: { width: 'auto', minWidth: 160 },
                    value: newScopeMode,
                    disabled: !snap.writable || saving,
                    onChange: (e) => setNewScopeMode(e.target.value),
                  },
                  h('option', { value: 'global' }, t.scopeGlobal),
                  h('option', { value: 'custom' }, 'Workspace Path…'),
                ),
                h(
                  'select',
                  {
                    className: 'dpm-select',
                    style: { width: 'auto', minWidth: 130 },
                    value: newCategory,
                    disabled: !snap.writable || saving,
                    onChange: (e) => setNewCategory(e.target.value),
                  },
                  CATEGORIES.map((cat) => h('option', { key: cat, value: cat }, t[`cat${cat}`])),
                ),
                newScopeMode === 'custom'
                  ? h('input', {
                      type: 'text',
                      className: 'dpm-input',
                      style: { flex: '1 1 200px' },
                      placeholder: t.scopeProjectPlaceholder,
                      value: newCustomPath,
                      onChange: (e) => setNewCustomPath(e.target.value),
                    })
                  : null,
              ),
              h(
                'div',
                { className: 'dpm-composer__row' },
                h('input', {
                  type: 'text',
                  className: 'dpm-input',
                  style: { flex: 1 },
                  placeholder: t.contentPlaceholder,
                  disabled: !snap.writable || saving,
                  value: newContent,
                  onChange: (e) => setNewContent(e.target.value),
                  onKeyDown: (e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      onAdd()
                    }
                  },
                }),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'dpm-btn dpm-btn--primary',
                    disabled: !snap.writable || saving || !newContent.trim(),
                    onClick: onAdd,
                  },
                  t.addBtn,
                ),
              ),
            ),
          ),

          h(
            'div',
            { className: 'dpm-card' },
            h(
              'div',
              { className: 'dpm-tabs' },
              h(
                'button',
                {
                  type: 'button',
                  className: 'dpm-tab',
                  'data-active': scopeFilter === 'all' ? 'true' : 'false',
                  onClick: () => setScopeFilter('all'),
                },
                `${t.filterAllScope} (${entries.length})`,
              ),
              uniqueScopes.map((sc) =>
                h(
                  'button',
                  {
                    key: sc,
                    type: 'button',
                    className: 'dpm-tab',
                    title: sc,
                    'data-active': scopeFilter === sc ? 'true' : 'false',
                    onClick: () => setScopeFilter(sc),
                  },
                  sc === 'global' ? 'Global' : baseScopeName(sc),
                ),
              ),
            ),
            h(
              'div',
              { className: 'dpm-tabs' },
              h(
                'button',
                {
                  type: 'button',
                  className: 'dpm-tab',
                  'data-active': catFilter === 'all' ? 'true' : 'false',
                  onClick: () => setCatFilter('all'),
                },
                t.filterAllCat,
              ),
              CATEGORIES.map((cat) =>
                h(
                  'button',
                  {
                    key: cat,
                    type: 'button',
                    className: 'dpm-tab',
                    'data-active': catFilter === cat ? 'true' : 'false',
                    onClick: () => setCatFilter(cat),
                  },
                  t[`cat${cat}`],
                ),
              ),
            ),
            filteredEntries.length === 0
              ? h('div', { className: 'dpm-empty' }, t.emptyList)
              : filteredEntries.map((item) =>
                  h(
                    'div',
                    { key: item.id, className: 'dpm-item', 'data-paused': item.enabled ? 'false' : 'true' },
                    h(
                      'div',
                      { className: 'dpm-item__meta' },
                      h(
                        'div',
                        { className: 'dpm-item__tags' },
                        h('span', { className: `dpm-cat dpm-cat--${item.category}` }, t[`cat${item.category}`]),
                        h('span', { className: 'dpm-scope', title: item.scope }, item.scope === 'global' ? 'Global' : baseScopeName(item.scope)),
                      ),
                      h(
                        'div',
                        { className: 'dpm-item__actions' },
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'dpm-btn dpm-btn--sm',
                            disabled: !snap.writable || saving,
                            onClick: () => {
                              updateEntries(
                                entries.map((e) => (e.id === item.id ? { ...e, enabled: !e.enabled, updatedAt: new Date().toISOString() } : e)),
                              )
                            },
                          },
                          item.enabled ? t.pauseTitle : t.enableTitle,
                        ),
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'dpm-btn dpm-btn--sm dpm-btn--danger',
                            disabled: !snap.writable || saving,
                            onClick: () => updateEntries(entries.filter((e) => e.id !== item.id)),
                          },
                          t.deleteTitle,
                        ),
                      ),
                    ),
                    h('input', {
                      type: 'text',
                      className: 'dpm-input',
                      disabled: !snap.writable || saving,
                      value: item.content,
                      onChange: (e) => {
                        const val = e.target.value
                        updateEntries(entries.map((row) => (row.id === item.id ? { ...row, content: val, updatedAt: new Date().toISOString() } : row)))
                      },
                    }),
                  ),
                ),
          ),

          h(
            'div',
            { className: 'dpm-foot' },
            h(
              'div',
              {
                className: feedback
                  ? `dpm-foot__status ${feedback.kind === 'ok' ? 'dpm-foot__status--ok' : 'dpm-foot__status--err'}`
                  : 'dpm-foot__status',
              },
              feedback ? feedback.text : null,
            ),
            h(
              'div',
              { className: 'dpm-foot__actions' },
              isDirty
                ? h(
                    'button',
                    {
                      type: 'button',
                      className: 'dpm-btn dpm-btn--ghost',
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
                  className: 'dpm-btn dpm-btn--primary',
                  disabled: !snap.writable || saving || !isDirty,
                  onClick: onSave,
                },
                saving ? t.saving : t.save,
              ),
            ),
          ),
          h('div', { className: 'dpm-tip' }, t.tip),
        )
      }
    }

    return {
      name: 'dsh-project-memory',
      inject: ['slots', 'locale', 'remote', 'remote.settings'],

      apply(ctx) {
        ctx.effect(installStyles)
        loadSettings(ctx)

        ctx.effect(() => {
          const disposers = []
          if (typeof ctx.remote?.$on === 'function') {
            try {
              disposers.push(ctx.remote.$on('settings/document-updated', () => loadSettings(ctx)))
            } catch {
              /* optional live reload */
            }
          }
          return () => {
            for (const d of disposers) d?.()
          }
        })

        const ProjectMemorySettingsTab = makeSettingsTab(ctx)

        ctx.slots.inject('settings.section', () =>
          ctx.slots.register(
            {
              name: 'settings.section',
              id: SETTINGS_NS,
              order: 43,
              label: () => getCopy(ctx).tabLabel,
            },
            ProjectMemorySettingsTab,
          ),
        )

        ctx.slots.inject('settings.section.icon', () =>
          ctx.slots.register(
            {
              name: 'settings.section.icon',
              id: SETTINGS_NS,
            },
            ProjectMemoryNavIcon,
          ),
        )
      },
    }
  },
})
