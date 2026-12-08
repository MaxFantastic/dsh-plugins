/**
 * Pure warm eye-care palette tokens, lifecycle controller, and WCAG contrast helpers
 * for dsh-eye-care.
 * Every token supplies both `{ light, dark }` strings as required by
 * @deepseek-ai/dsh-client-ui-theme `ThemeRuntime.overrideTokens`.
 */

export const SETTINGS_NS = 'eye-care'
export const OVERRIDE_SOURCE = 'dsh-eye-care'

export const DEFAULT_CONFIG = Object.freeze({
  enabled: false,
})

/**
 * Non-invasive warm eye-care CSS token overrides layered only while Eye-Care Mode is ON.
 * Softens blue-white glare into warm paper (light) / warm sepia charcoal (dark) while
 * keeping high contrast across primary text, secondary metadata, borders, code blocks, and buttons.
 */
export const EYE_CARE_TOKENS = Object.freeze({
  // Base & layered surfaces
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

  // Sidebar, composer input, menus, tooltips, markdown & code surfaces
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

  // Borders
  '--dsw-alias-border-l1': { light: 'rgba(96, 74, 46, 0.10)', dark: 'rgba(235, 218, 190, 0.10)' },
  '--dsw-alias-border-l2': { light: 'rgba(96, 74, 46, 0.16)', dark: 'rgba(235, 218, 190, 0.15)' },
  '--dsw-alias-border-l2-darkmode-thin': { light: 'rgba(96, 74, 46, 0.16)', dark: 'rgba(235, 218, 190, 0.15)' },
  '--dsw-alias-border-l3': { light: 'rgba(96, 74, 46, 0.22)', dark: 'rgba(235, 218, 190, 0.21)' },
  '--dsw-alias-border-l4': { light: 'rgba(96, 74, 46, 0.28)', dark: 'rgba(235, 218, 190, 0.27)' },
  '--dsw-alias-border-selected': { light: '#4B679E', dark: '#88A2DC' },

  // Typography
  '--dsw-alias-label-primary': { light: '#2B241B', dark: '#EFE6D5' },
  '--dsw-alias-label-primary-bluish': { light: '#2B241B', dark: '#EFE6D5' },
  '--dsw-alias-label-primary-dimmed': { light: '#3A3126', dark: '#E2D7C3' },
  '--dsw-alias-label-secondary': { light: '#5A4D3E', dark: '#C6B9A3' },
  '--dsw-alias-label-tertiary': { light: '#665847', dark: '#B0A28C' },
  '--dsw-alias-label-caption': { light: '#6E604E', dark: '#A69883' },
  '--dsw-alias-label-on-color': { light: '#FAF5EC', dark: '#FAF5EC' },
  '--dsw-alias-menu-icon': { light: '#3F352A', dark: '#DED2BE' },
  '--dsw-alias-link': { light: '#3B5998', dark: '#9CB4E8' },

  // Controls & interactive states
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
})

export function normalizeConfig(raw) {
  return {
    enabled: Boolean(raw && typeof raw === 'object' ? raw.enabled : DEFAULT_CONFIG.enabled),
  }
}

/**
 * Pure lifecycle controller managing `ctx.theme.overrideTokens(OVERRIDE_SOURCE, EYE_CARE_TOKENS)`.
 * Calling `applyEnabled(false)` or `dispose()` tears down only our own override layer, restoring
 * the underlying default DSH light/dark appearance completely untouched.
 */
export function createEyeCareController(themeRuntime, tokens = EYE_CARE_TOKENS) {
  let removeLayer = null
  let disposed = false

  function deactivate() {
    if (typeof removeLayer === 'function') {
      const fn = removeLayer
      removeLayer = null
      fn()
    }
  }

  function applyEnabled(enabled) {
    if (disposed) return false
    const want = Boolean(enabled)
    if (want) {
      if (!removeLayer && themeRuntime && typeof themeRuntime.overrideTokens === 'function') {
        removeLayer = themeRuntime.overrideTokens(OVERRIDE_SOURCE, tokens)
      }
      return Boolean(removeLayer)
    }
    deactivate()
    return false
  }

  function isActive() {
    return typeof removeLayer === 'function'
  }

  function dispose() {
    if (disposed) return
    disposed = true
    deactivate()
  }

  return {
    applyEnabled,
    isActive,
    dispose,
  }
}

function linearChannel(c255) {
  const s = c255 / 255
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
}

export function hexLuminance(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim())
  if (!m) throw new Error(`Invalid 6-digit hex color: ${hex}`)
  const n = parseInt(m[1], 16)
  const r = (n >> 16) & 255
  const g = (n >> 8) & 255
  const b = n & 255
  return 0.2126 * linearChannel(r) + 0.7152 * linearChannel(g) + 0.0722 * linearChannel(b)
}

export function contrastRatio(hexA, hexB) {
  const l1 = hexLuminance(hexA)
  const l2 = hexLuminance(hexB)
  const hi = Math.max(l1, l2)
  const lo = Math.min(l1, l2)
  return (hi + 0.05) / (lo + 0.05)
}
