import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

import {
  DEFAULT_CONFIG,
  EYE_CARE_TOKENS,
  OVERRIDE_SOURCE,
  contrastRatio,
  createEyeCareController,
  normalizeConfig,
} from '../lib/palette.js'

function createMockThemeRuntime(initialScheme = 'light') {
  let scheme = initialScheme
  const overrides = new Map()
  let seq = 0
  let domAppliedTokens = new Set()
  const domInlineVars = new Map()
  const registeredThemes = ['light', 'dark']

  function syncDom() {
    for (const prevName of domAppliedTokens) {
      domInlineVars.delete(prevName)
    }
    domAppliedTokens = new Set()
    const ordered = [...overrides.values()].sort((a, b) => a.seq - b.seq)
    for (const layer of ordered) {
      for (const [k, pair] of Object.entries(layer.tokens)) {
        domInlineVars.set(k, pair[scheme])
        domAppliedTokens.add(k)
      }
    }
  }

  return {
    overrideTokens(source, tokens) {
      const layer = { seq: seq++, tokens }
      overrides.set(source, layer)
      syncDom()
      return () => {
        if (overrides.get(source) !== layer) return
        overrides.delete(source)
        syncDom()
      }
    },
    setScheme(nextScheme) {
      scheme = nextScheme
      syncDom()
    },
    getDomVars: () => new Map(domInlineVars),
    getRegisteredThemes: () => [...registeredThemes],
    hasOverrideSource: (src) => overrides.has(src),
  }
}

describe('dsh-eye-care palette & toggle lifecycle', () => {
  it('defaults to disabled so original DSH appearance is completely untouched', () => {
    assert.deepEqual(DEFAULT_CONFIG, { enabled: false })
    assert.deepEqual(normalizeConfig(undefined), { enabled: false })
    assert.deepEqual(normalizeConfig({ enabled: true }), { enabled: true })

    const runtime = createMockThemeRuntime('light')
    const controller = createEyeCareController(runtime)
    controller.applyEnabled(DEFAULT_CONFIG.enabled)

    assert.equal(controller.isActive(), false)
    assert.equal(runtime.hasOverrideSource(OVERRIDE_SOURCE), false)
    assert.equal(runtime.getDomVars().size, 0)
    assert.deepEqual(runtime.getRegisteredThemes(), ['light', 'dark'])
  })

  it('supplies valid { light, dark } pairs for every overridden token', () => {
    const keys = Object.keys(EYE_CARE_TOKENS)
    assert.ok(keys.length >= 25, 'Expected comprehensive surface/text/control token overrides')
    for (const key of keys) {
      const pair = EYE_CARE_TOKENS[key]
      assert.equal(typeof pair.light, 'string', `${key}.light must be string`)
      assert.equal(typeof pair.dark, 'string', `${key}.dark must be string`)
      assert.ok(pair.light.trim().length > 0 && pair.dark.trim().length > 0)
    }
  })

  it('guarantees WCAG readability contrast on warm light and dark surfaces', () => {
    const lightBg = EYE_CARE_TOKENS['--dsw-alias-bg-base'].light
    const lightLayer1 = EYE_CARE_TOKENS['--dsw-alias-bg-layer-1'].light
    const lightPrimary = EYE_CARE_TOKENS['--dsw-alias-label-primary'].light
    const lightSecondary = EYE_CARE_TOKENS['--dsw-alias-label-secondary'].light
    const lightTertiary = EYE_CARE_TOKENS['--dsw-alias-label-tertiary'].light
    const lightBtnBg = EYE_CARE_TOKENS['--dsw-alias-button-primary-fill'].light
    const lightBtnFg = EYE_CARE_TOKENS['--dsw-alias-label-on-color'].light

    assert.ok(contrastRatio(lightPrimary, lightBg) >= 7.0)
    assert.ok(contrastRatio(lightPrimary, lightLayer1) >= 7.0)
    assert.ok(contrastRatio(lightSecondary, lightBg) >= 4.5)
    assert.ok(contrastRatio(lightTertiary, lightBg) >= 4.5)
    assert.ok(contrastRatio(lightBtnFg, lightBtnBg) >= 4.5)

    const darkBg = EYE_CARE_TOKENS['--dsw-alias-bg-base'].dark
    const darkLayer2 = EYE_CARE_TOKENS['--dsw-alias-bg-layer-2'].dark
    const darkPrimary = EYE_CARE_TOKENS['--dsw-alias-label-primary'].dark
    const darkSecondary = EYE_CARE_TOKENS['--dsw-alias-label-secondary'].dark
    const darkTertiary = EYE_CARE_TOKENS['--dsw-alias-label-tertiary'].dark
    const darkBtnBg = EYE_CARE_TOKENS['--dsw-alias-button-primary-fill'].dark
    const darkBtnFg = EYE_CARE_TOKENS['--dsw-alias-label-on-color'].dark

    assert.ok(contrastRatio(darkPrimary, darkBg) >= 7.0)
    assert.ok(contrastRatio(darkPrimary, darkLayer2) >= 7.0)
    assert.ok(contrastRatio(darkSecondary, darkLayer2) >= 4.5)
    assert.ok(contrastRatio(darkTertiary, darkLayer2) >= 4.5)
    assert.ok(contrastRatio(darkBtnFg, darkBtnBg) >= 4.5)
  })

  it('applies warm tokens when toggled ON, restores exact default state when toggled OFF, and cleans up on dispose', () => {
    const runtime = createMockThemeRuntime('light')
    const controller = createEyeCareController(runtime)

    // Toggle ON in light mode
    controller.applyEnabled(true)
    assert.equal(controller.isActive(), true)
    assert.equal(runtime.getDomVars().get('--dsw-alias-bg-base'), '#F5EFE4')
    assert.equal(runtime.getDomVars().get('--dsw-alias-label-primary'), '#2B241B')

    // Idempotent repeat call
    controller.applyEnabled(true)
    assert.equal(controller.isActive(), true)

    // Underlying dark mode follows cleanly without registering extra theme
    runtime.setScheme('dark')
    assert.equal(runtime.getDomVars().get('--dsw-alias-bg-base'), '#1F1C17')
    assert.equal(runtime.getDomVars().get('--dsw-alias-label-primary'), '#EFE6D5')

    // Toggle OFF -> 100% of custom vars retracted
    controller.applyEnabled(false)
    assert.equal(controller.isActive(), false)
    assert.equal(runtime.hasOverrideSource(OVERRIDE_SOURCE), false)
    assert.equal(runtime.getDomVars().size, 0)

    // Re-enable (simulating persisted enabled: true reload) then dispose
    const reloaded = createEyeCareController(runtime)
    reloaded.applyEnabled(normalizeConfig({ enabled: true }).enabled)
    assert.equal(reloaded.isActive(), true)
    assert.equal(runtime.getDomVars().get('--dsw-alias-bg-base'), '#1F1C17')
    reloaded.dispose()
    assert.equal(reloaded.isActive(), false)
    assert.equal(runtime.getDomVars().size, 0)
  })
})
