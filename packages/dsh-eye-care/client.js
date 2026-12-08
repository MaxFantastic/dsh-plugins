/**
 * Browser client plugin for dsh-eye-care:
 * - Independent warm Eye-Care Mode toggle (does NOT add light/dark modes or touch default appearance when OFF)
 * - Uses native `ctx.theme.overrideTokens('dsh-eye-care', EYE_CARE_TOKENS)` with exact disposer cleanup
 * - Persists choice via native DSH `remote.settings` (`eye-care` namespace) & live-syncs `settings/document-updated`
 * - Entry points:
 *   1) `settings.general.item` (directly below Appearance in Settings -> General)
 *   2) `settings.section` + `settings.section.icon` (dedicated Eye-Care settings page)
 */
window.__ModuleLoader__.load({
  id: 'dsh-eye-care',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useEffect, useState } = React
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

    const SETTINGS_NS = 'eye-care'
    const OVERRIDE_SOURCE = 'dsh-eye-care'

    const EYE_CARE_TOKENS = {
      '--dsw-alias-bg-base': { light: '#F5EFE4', dark: '#1F1C17' },
      '--dsw-alias-bg-layer-1': { light: '#FAF5EC', dark: '#27231D' },
      '--dsw-alias-bg-layer-2': { light: '#F1E9DB', dark: '#2F2A22' },
      '--dsw-alias-bg-layer-3': { light: '#EBE2D2', dark: '#363027' },
      '--dsw-alias-bg-overlay': { light: '#EFE7D8', dark: '#2C2720' },
      '--dsw-alias-bg-skeleton': { light: 'rgba(96, 74, 46, 0.055)', dark: 'rgba(235, 218, 190, 0.06)' },
      '--dsw-alias-bg-module-platform': { light: '#EDE4D4', dark: '#2E2921' },
      '--dsw-alias-bg-multi-select': { light: '#EDE4D4', dark: '#2E2921' },
      '--dsw-alias-bg-document-preview': { light: '#EDE4D4', dark: '#2E2921' },
      '--dsw-alias-card-fill': { light: '#FAF5EC', dark: '#27231D' },
      '--dsw-alias-card-fill-hover': { light: '#EFE7D8', dark: '#312C24' },
      '--dsw-alias-card-tile-fill': { light: 'rgba(250, 245, 236, 0.72)', dark: 'rgba(47, 42, 34, 0.72)' },

      '--dsw-specific-sidebar-fill': { light: '#EFE8DA', dark: '#1A1713' },
      '--dsw-specific-sidebar-tint': { light: '#EBE2D2', dark: '#221E19' },
      '--dsw-specific-sidebar-nav-item-active': { light: '#E5DAC6', dark: '#302A22' },
      '--dsw-specific-input-major': { light: '#FCF8F1', dark: '#29241E' },
      '--dsw-specific-bubble': { light: '#EBE2D1', dark: '#302B23' },
      '--dsw-specific-bubble-highlight': { light: '#E3D8C3', dark: '#393229' },
      '--dsw-specific-menu': { light: '#FAF5EC', dark: '#28241E' },
      '--dsw-specific-selector': { light: '#FAF5EC', dark: '#28241E' },
      '--dsw-specific-tip': { light: '#EFE7D8', dark: '#2C2720' },
      '--dsw-alias-markdown-code-block': { light: '#EFE7D8', dark: '#26221C' },
      '--dsw-alias-markdown-code-block-banner': { light: '#E8DEC9', dark: '#2D2821' },
      '--dsw-alias-markdown-code-segment-selected': { light: '#FAF5EC', dark: '#353027' },
      '--dsw-alias-markdown-code-segment-unselected': { light: '#E6DCC8', dark: '#221E18' },
      '--dsw-alias-markdown-inline-code': { light: '#EBE2D1', dark: '#302B23' },
      '--dsw-alias-markdown-citation': { light: '#E7DEC9', dark: '#322C24' },
      '--dsw-alias-markdown-tag': { light: '#EBE2D1', dark: '#302B23' },
      '--dsw-alias-turn-trigger-bg': { light: '#EFE7D8', dark: '#26221C' },
      '--dsw-alias-turn-trigger-bg-hover': { light: '#E6DCC8', dark: '#312B23' },

      '--dsw-alias-border-l1': { light: 'rgba(96, 74, 46, 0.10)', dark: 'rgba(235, 218, 190, 0.10)' },
      '--dsw-alias-border-l2': { light: 'rgba(96, 74, 46, 0.16)', dark: 'rgba(235, 218, 190, 0.15)' },
      '--dsw-alias-border-l2-darkmode-thin': { light: 'rgba(96, 74, 46, 0.16)', dark: 'rgba(235, 218, 190, 0.15)' },
      '--dsw-alias-border-l3': { light: 'rgba(96, 74, 46, 0.22)', dark: 'rgba(235, 218, 190, 0.21)' },
      '--dsw-alias-border-l4': { light: 'rgba(96, 74, 46, 0.28)', dark: 'rgba(235, 218, 190, 0.27)' },
      '--dsw-alias-border-selected': { light: '#4B679E', dark: '#88A2DC' },

      '--dsw-alias-label-primary': { light: '#2B241B', dark: '#EFE6D5' },
      '--dsw-alias-label-primary-bluish': { light: '#2B241B', dark: '#EFE6D5' },
      '--dsw-alias-label-primary-dimmed': { light: '#3A3126', dark: '#E2D7C3' },
      '--dsw-alias-label-secondary': { light: '#5A4D3E', dark: '#C6B9A3' },
      '--dsw-alias-label-tertiary': { light: '#665847', dark: '#B0A28C' },
      '--dsw-alias-label-caption': { light: '#6E604E', dark: '#A69883' },
      '--dsw-alias-label-on-color': { light: '#FAF5EC', dark: '#FAF5EC' },
      '--dsw-alias-menu-icon': { light: '#3F352A', dark: '#DED2BE' },
      '--dsw-alias-link': { light: '#3B5998', dark: '#9CB4E8' },

      '--dsw-alias-brand-primary': { light: '#3F5D99', dark: '#4765A1' },
      '--dsw-alias-button-primary-fill': { light: '#3F5D99', dark: '#4765A1' },
      '--dsw-alias-button-primary-hover': { light: '#344E82', dark: '#5473B3' },
      '--dsw-alias-button-primary-dimmed': { light: '#E6DDD0', dark: '#332E26' },
      '--dsw-alias-button-elevated-fill': { light: '#FAF5EC', dark: '#2B2620' },
      '--dsw-alias-button-floating-fill': { light: '#FAF5EC', dark: '#2B2620' },
      '--dsw-alias-button-floating-hover': { light: '#EFE7D8', dark: '#352F27' },
      '--dsw-alias-interactive-bg-hover': { light: 'rgba(96, 74, 46, 0.08)', dark: 'rgba(235, 218, 190, 0.08)' },
      '--dsw-alias-interactive-bg-active': { light: 'rgba(96, 74, 46, 0.13)', dark: 'rgba(235, 218, 190, 0.13)' },
      '--dsw-alias-interactive-bg-hover-solid': { light: '#E9E0CF', dark: '#352F27' },
      '--dsw-alias-switch-thumb': { light: '#FCF8F1', dark: '#EFE6D5' },
      '--dsw-alias-scrollbar-bg-l1': { light: '#DED3C1', dark: '#413A30' },
      '--dsw-alias-scrollbar-hover-l1': { light: '#CBBFA9', dark: '#534A3D' },
    }

    const COPY = {
      zh: {
        tabLabel: '护眼模式',
        title: 'Eye-Care 护眼模式',
        subtitle: '独立的柔和暖色阅读开关。不改动原生外观或日/夜模式选项，开启即柔化蓝白刺眼光，关闭立即完整恢复原样。',
        generalTitle: '护眼模式',
        generalDesc: '启用柔和暖纸底色（浅色）或暖调炭褐底色（深色），保持文字与控件高对比可读。关闭后立即恢复原有默认外观。',
        statusOn: '已开启护眼暖色',
        statusOff: '已关闭（默认外观）',
        toggleTitle: '开启护眼模式',
        toggleDesc: '选择会立即保存并同步到本配置文件（可用 /eyecare 快速切换）。',
        previewTitle: '可读性与控件对比预览',
        previewLead: '开启后，侧边栏、对话背景、代码块与按钮都会以低眩光暖色叠加呈现，同时保证正文清晰锐利。',
        previewMeta: '浅色基调：暖米纸 #F5EFE4 · 深色基调：暖炭褐 #1F1C17 · 关闭开关即刻 100% 撤回覆盖层',
        previewCode: 'const status = eyeCare ? "warm-comfort" : "native-default"',
        previewBtn: '主要操作按钮',
        previewSecondaryBtn: '次要按钮',
        readonly: '当前 profile 配置不可写（仅可临时体验切换，无法写入持久化配置）。',
        errorPrefix: '保存失败',
        savedNote: '已保存偏好并实时生效',
        tip: '入口提示：也可以直接在「设置 → 通用设置 → 护眼模式」随时开关，或在聊天框输入 /eyecare toggle。',
      },
      en: {
        tabLabel: 'Eye-Care',
        title: 'Eye-Care Mode',
        subtitle: 'An independent warm-tint reading layer. Leaves default Light/Dark modes untouched when OFF and restores native styling cleanly.',
        generalTitle: 'Eye-Care Mode',
        generalDesc: 'Applies a soft warm-paper (light) or warm-sepia (dark) surface layer with crisp text contrast. Turn OFF to restore original look.',
        statusOn: 'Warm Layer Active',
        statusOff: 'OFF (Native Default)',
        toggleTitle: 'Enable Eye-Care Mode',
        toggleDesc: 'Your choice persists automatically in DSH settings (or use /eyecare toggle in chat).',
        previewTitle: 'Readability & Control Contrast Preview',
        previewLead: 'Softens blue-white glare across panels, composer, code blocks, and borders while preserving sharp text and buttons.',
        previewMeta: 'Light surface #F5EFE4 · Dark surface #1F1C17 · Disabling cleanly retracts every token override',
        previewCode: 'const status = eyeCare ? "warm-comfort" : "native-default"',
        previewBtn: 'Primary Action',
        previewSecondaryBtn: 'Secondary',
        readonly: 'Current profile settings are read-only; toggle works for this session.',
        errorPrefix: 'Failed to save',
        savedNote: 'Preference saved & applied live',
        tip: 'Quick access: Also available directly under Settings -> General -> Eye-Care Mode, or via /eyecare toggle.',
      },
    }

    function activeLocale(ctx) {
      const snapshot = ctx?.locale?.getLocale?.()
      return typeof snapshot?.active === 'string' ? snapshot.active : ''
    }

    function getCopy(ctx) {
      return activeLocale(ctx).toLowerCase().startsWith('zh') ? COPY.zh : COPY.en
    }

    function unwrap(res) {
      if (res && res.ok === true) return res.value
      const msg = res?.error ? `${res.error.code || 'ERROR'}: ${res.error.message || 'Unknown error'}` : 'Remote call failed'
      throw new Error(msg)
    }

    let storeState = {
      loaded: false,
      loading: false,
      saving: false,
      writable: true,
      revision: undefined,
      enabled: false,
      error: null,
      notice: null,
    }
    const listeners = new Set()
    let inflightLoad = null
    let removeOverrideLayer = null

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

    function applyThemeOverride(ctx, wantEnabled) {
      const want = Boolean(wantEnabled)
      if (want) {
        if (!removeOverrideLayer && typeof ctx?.theme?.overrideTokens === 'function') {
          removeOverrideLayer = ctx.theme.overrideTokens(OVERRIDE_SOURCE, EYE_CARE_TOKENS)
        }
      } else if (typeof removeOverrideLayer === 'function') {
        const fn = removeOverrideLayer
        removeOverrideLayer = null
        fn()
      }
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
          const enabled = Boolean(nsEntry?.value?.enabled)
          applyThemeOverride(ctx, enabled)
          setStore({
            loaded: true,
            loading: false,
            writable: settingsRes?.writable !== false,
            revision: nsEntry?.revision,
            enabled,
            error: null,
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

    async function setEyeCareEnabled(ctx, nextEnabled) {
      const next = Boolean(nextEnabled)
      const prev = storeState.enabled
      const t = getCopy(ctx)
      applyThemeOverride(ctx, next)
      setStore({ enabled: next, error: null, notice: null })

      if (!storeState.writable || !ctx?.remote?.settings) return
      setStore({ saving: true })
      try {
        unwrap(await ctx.remote.settings.update(SETTINGS_NS, { enabled: next }, storeState.revision))
        const described = unwrap(await ctx.remote.settings.describe())
        const nsEntry = (described?.namespaces || []).find((n) => n?.ns === SETTINGS_NS)
        setStore({
          saving: false,
          revision: nsEntry?.revision,
          enabled: nsEntry ? Boolean(nsEntry.value?.enabled) : next,
          notice: t.savedNote,
        })
      } catch (err) {
        applyThemeOverride(ctx, prev)
        setStore({
          saving: false,
          enabled: prev,
          error: `${t.errorPrefix}: ${String(err?.message || err)}`,
        })
      }
    }

    const CSS = `
.dec-general-row{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:16px 0;border-bottom:0.5px solid var(--dsw-alias-border-l2)}
.dec-general-row__copy{min-width:0;flex:1}
.dec-general-row__head{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.dec-general-row__title{font-size:14px;font-weight:400;line-height:22px;color:var(--dsw-alias-label-primary)}
.dec-general-row__desc{margin-top:3px;font-size:12px;line-height:1.45;color:var(--dsw-alias-label-secondary)}
.dec-pill{display:inline-flex;align-items:center;gap:5px;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:600;white-space:nowrap;flex:none}
.dec-pill--on{background:rgba(217,119,6,.14);color:#b45309}
.dec-pill--off{background:var(--dsw-alias-bg-skeleton);color:var(--dsw-alias-label-secondary)}
body[data-ds-dark-theme] .dec-pill--on{background:rgba(245,158,11,.18);color:#fbbf24}
.dec-toggle{position:relative;width:40px;height:22px;border-radius:999px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-skeleton);padding:0;cursor:pointer;flex:none;transition:background-color .16s ease,border-color .16s ease}
.dec-toggle[data-checked="true"]{background:var(--dsw-alias-brand-primary,#3F5D99);border-color:var(--dsw-alias-brand-primary,#3F5D99)}
.dec-toggle__thumb{position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:var(--dsw-alias-switch-thumb,#fff);box-shadow:0 1px 2px rgba(0,0,0,.22);transition:transform .16s ease}
.dec-toggle[data-checked="true"] .dec-toggle__thumb{transform:translateX(18px)}
.dec-toggle:disabled{opacity:.52;cursor:not-allowed}

.dec-root{max-width:740px;padding:4px 0 32px;color:var(--dsw-alias-label-primary);font:inherit}
.dec-head{margin-bottom:16px}
.dec-title{margin:0;font-size:18px;font-weight:650;letter-spacing:-.015em;line-height:1.3}
.dec-subtitle{margin:5px 0 0;font-size:12.5px;line-height:1.55;color:var(--dsw-alias-label-secondary)}
.dec-card{border:1px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-layer-1,var(--dsw-alias-bg-base));padding:16px;margin-bottom:12px}
.dec-card__title{margin:0 0 10px;font-size:13.5px;font-weight:600;color:var(--dsw-alias-label-primary)}
.dec-banner{padding:10px 12px;border-radius:9px;font-size:12px;background:var(--dsw-alias-bg-skeleton);color:var(--dsw-alias-label-secondary);margin-bottom:12px}
.dec-banner--err{background:rgba(239,68,68,.12);color:#dc2626}
.dec-preview{border:1px solid var(--dsw-alias-border-l2);border-radius:10px;background:var(--dsw-alias-bg-base);padding:14px}
.dec-preview__lead{font-size:13px;line-height:1.55;color:var(--dsw-alias-label-primary);margin:0 0 6px}
.dec-preview__meta{font-size:11.5px;line-height:1.45;color:var(--dsw-alias-label-secondary);margin:0 0 10px}
.dec-preview__code{display:block;padding:8px 10px;border-radius:8px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-markdown-code-block,var(--dsw-alias-bg-skeleton));color:var(--dsw-alias-label-primary);font-family:var(--ds-font-family-code,ui-monospace,Consolas,monospace);font-size:12px;margin-bottom:12px}
.dec-preview__actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.dec-btn{display:inline-flex;align-items:center;justify-content:center;height:32px;padding:0 14px;border-radius:8px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-button-elevated-fill,var(--dsw-alias-bg-base));color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;font-weight:500;line-height:1;white-space:nowrap;cursor:pointer}
.dec-btn--primary{border-color:var(--dsw-alias-button-primary-fill,var(--dsw-alias-brand-primary,#3F5D99));background:var(--dsw-alias-button-primary-fill,var(--dsw-alias-brand-primary,#3F5D99));color:var(--dsw-alias-label-on-color,#fff)}
.dec-status{margin-top:10px;font-size:12px;font-weight:500;color:#16a34a;min-height:18px}
.dec-tip{margin-top:8px;font-size:11.5px;color:var(--dsw-alias-label-secondary);line-height:1.5}
`

    function installStyles() {
      const existing = document.getElementById('dsh-eye-care-style')
      if (existing) return () => {}
      const style = document.createElement('style')
      style.id = 'dsh-eye-care-style'
      style.textContent = CSS
      document.head.appendChild(style)
      return () => style.remove()
    }

    /**
     * Distinctive monochrome outline icon: soft eye silhouette.
     */
    function EyeCareNavIcon(props) {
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
        h('path', { d: 'M1.8 9s2.7-4.5 7.2-4.5S16.2 9 16.2 9s-2.7 4.5-7.2 4.5S1.8 9 1.8 9Z' }),
        h('circle', { cx: 9, cy: 9, r: 2.25 }),
      )
    }

    function Toggle({ checked, disabled, onChange, label }) {
      return h(
        'button',
        {
          type: 'button',
          role: 'switch',
          'aria-checked': checked ? 'true' : 'false',
          'aria-label': label || 'Eye-Care Mode',
          'data-checked': checked ? 'true' : 'false',
          disabled,
          className: 'dec-toggle',
          onClick: () => onChange(!checked),
        },
        h('span', { className: 'dec-toggle__thumb' }),
      )
    }

    function makeGeneralItem(ctx) {
      return function EyeCareGeneralRow() {
        const snap = useSyncExternalStore(subscribeStore, getStoreSnapshot)
        const t = getCopy(ctx)
        useEffect(() => {
          if (!snap.loaded && !snap.loading) loadSettings(ctx)
        }, [])

        return h(
          'div',
          { className: 'dec-general-row' },
          h(
            'div',
            { className: 'dec-general-row__copy' },
            h(
              'div',
              { className: 'dec-general-row__head' },
              h('span', { className: 'dec-general-row__title' }, t.generalTitle),
              h(
                'span',
                { className: `dec-pill ${snap.enabled ? 'dec-pill--on' : 'dec-pill--off'}` },
                snap.enabled ? t.statusOn : t.statusOff,
              ),
            ),
            h('div', { className: 'dec-general-row__desc' }, t.generalDesc),
          ),
          h(Toggle, {
            checked: snap.enabled,
            disabled: snap.saving,
            label: t.generalTitle,
            onChange: (next) => setEyeCareEnabled(ctx, next),
          }),
        )
      }
    }

    function makeSettingsTab(ctx) {
      return function EyeCareSettingsTab() {
        const snap = useSyncExternalStore(subscribeStore, getStoreSnapshot)
        const t = getCopy(ctx)
        useEffect(() => {
          if (!snap.loaded && !snap.loading) loadSettings(ctx)
        }, [])

        return h(
          'div',
          { className: 'dec-root' },
          h(
            'div',
            { className: 'dec-head' },
            h('h2', { className: 'dec-title' }, t.title),
            h('p', { className: 'dec-subtitle' }, t.subtitle),
          ),

          !snap.writable ? h('div', { className: 'dec-banner' }, t.readonly) : null,
          snap.error ? h('div', { className: 'dec-banner dec-banner--err' }, snap.error) : null,

          h(
            'div',
            { className: 'dec-card' },
            h(
              'div',
              { className: 'dec-general-row', style: { padding: 0, borderBottom: 0 } },
              h(
                'div',
                { className: 'dec-general-row__copy' },
                h(
                  'div',
                  { className: 'dec-general-row__head' },
                  h('span', { style: { fontSize: 14, fontWeight: 600 } }, t.toggleTitle),
                  h(
                    'span',
                    { className: `dec-pill ${snap.enabled ? 'dec-pill--on' : 'dec-pill--off'}` },
                    snap.enabled ? t.statusOn : t.statusOff,
                  ),
                ),
                h('div', { className: 'dec-general-row__desc' }, t.toggleDesc),
              ),
              h(Toggle, {
                checked: snap.enabled,
                disabled: snap.saving,
                label: t.toggleTitle,
                onChange: (next) => setEyeCareEnabled(ctx, next),
              }),
            ),
            snap.notice ? h('div', { className: 'dec-status' }, snap.notice) : null,
          ),

          h(
            'div',
            { className: 'dec-card' },
            h('h3', { className: 'dec-card__title' }, t.previewTitle),
            h(
              'div',
              { className: 'dec-preview' },
              h('p', { className: 'dec-preview__lead' }, t.previewLead),
              h('p', { className: 'dec-preview__meta' }, t.previewMeta),
              h('code', { className: 'dec-preview__code' }, t.previewCode),
              h(
                'div',
                { className: 'dec-preview__actions' },
                h('button', { type: 'button', className: 'dec-btn dec-btn--primary', onClick: () => setEyeCareEnabled(ctx, !snap.enabled) }, t.previewBtn),
                h('button', { type: 'button', className: 'dec-btn', onClick: () => setEyeCareEnabled(ctx, false) }, t.previewSecondaryBtn),
              ),
            ),
          ),

          h('div', { className: 'dec-tip' }, t.tip),
        )
      }
    }

    return {
      name: 'dsh-eye-care',
      inject: ['slots', 'locale', 'remote', 'remote.settings', 'theme'],

      apply(ctx) {
        ctx.effect(installStyles)
        ctx.effect(() => () => applyThemeOverride(ctx, false))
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

        const EyeCareGeneralRow = makeGeneralItem(ctx)
        const EyeCareSettingsTab = makeSettingsTab(ctx)

        ctx.slots.inject('settings.general.item', () =>
          ctx.slots.register(
            {
              name: 'settings.general.item',
              id: SETTINGS_NS,
              order: 10.5,
            },
            EyeCareGeneralRow,
          ),
        )

        ctx.slots.inject('settings.section', () =>
          ctx.slots.register(
            {
              name: 'settings.section',
              id: SETTINGS_NS,
              order: 45,
              label: () => getCopy(ctx).tabLabel,
            },
            EyeCareSettingsTab,
          ),
        )

        ctx.slots.inject('settings.section.icon', () =>
          ctx.slots.register(
            {
              name: 'settings.section.icon',
              id: SETTINGS_NS,
            },
            EyeCareNavIcon,
          ),
        )
      },
    }
  },
})
