import z from '@deepseek-ai/schemastery'
import { DEFAULT_CONFIG, SETTINGS_NS } from './lib/palette.js'

export const name = 'eye-care'

export const Config = z.object({
  enabled: z.boolean().default(DEFAULT_CONFIG.enabled).volatile(),
})

function readEnabled(raw) {
  const entry = raw?.enabled
  if (entry && typeof entry.get === 'function') {
    const val = entry.get()
    return val !== undefined ? Boolean(val) : DEFAULT_CONFIG.enabled
  }
  return entry !== undefined ? Boolean(entry) : DEFAULT_CONFIG.enabled
}

export function apply(ctx, config) {
  ctx.inject(['settings'], (child) => {
    child.effect(() => child.settings.configure({ auto: false }, ctx.fiber))
  })

  // Optional /eyecare slash command in chat to inspect or toggle Eye-Care Mode quickly
  ctx.inject(['commands'], (child) => {
    child.commands.register({
      definitionId: '@maxfantastic/dsh-eye-care',
      name: 'eyecare',
      description: 'Inspect or toggle independent warm Eye-Care Mode (on | off | toggle | status)',
      input: { hint: '[on | off | toggle | status]' },
      handler: async ({ rawInput }) => {
        const arg = String(rawInput || '').trim().toLowerCase()
        const current = readEnabled(config)

        if (!arg || arg === 'status') {
          return {
            kind: 'success',
            text: `Eye-Care Mode is currently ${current ? 'ON (warm palette active)' : 'OFF (default appearance)'}.`,
          }
        }

        let next = current
        if (arg === 'on' || arg === 'enable' || arg === '1' || arg === 'true') next = true
        else if (arg === 'off' || arg === 'disable' || arg === '0' || arg === 'false') next = false
        else if (arg === 'toggle') next = !current
        else {
          return {
            kind: 'success',
            text: 'Usage: /eyecare [on | off | toggle | status]',
          }
        }

        const settingsService = ctx.get('settings')
        if (settingsService && typeof settingsService.update === 'function') {
          await settingsService.update(SETTINGS_NS, { enabled: next })
        }

        return {
          kind: 'success',
          text: `Eye-Care Mode switched ${next ? 'ON (warm palette applied)' : 'OFF (default appearance restored)'}.`,
        }
      },
    })
  })
}

export default { name, Config, apply }
