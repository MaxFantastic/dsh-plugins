import z from '@deepseek-ai/schemastery'
import { DEFAULT_CONFIG, SOUND_STYLES } from './lib/notify-logic.js'

export const name = 'turn-notify'

export const Config = z.object({
  enabled: z.boolean().default(DEFAULT_CONFIG.enabled).volatile(),
  onlyWhenUnfocused: z.boolean().default(DEFAULT_CONFIG.onlyWhenUnfocused).volatile(),
  minDurationSec: z.number().default(DEFAULT_CONFIG.minDurationSec).volatile(),
  notifyOnComplete: z.boolean().default(DEFAULT_CONFIG.notifyOnComplete).volatile(),
  notifyOnError: z.boolean().default(DEFAULT_CONFIG.notifyOnError).volatile(),
  notifyOnApproval: z.boolean().default(DEFAULT_CONFIG.notifyOnApproval).volatile(),
  soundEnabled: z.boolean().default(DEFAULT_CONFIG.soundEnabled).volatile(),
  soundStyle: z.union(SOUND_STYLES).default(DEFAULT_CONFIG.soundStyle).volatile(),
  soundVolume: z.number().default(DEFAULT_CONFIG.soundVolume).volatile(),
  cooldownSec: z.number().default(DEFAULT_CONFIG.cooldownSec).volatile(),
})

export function apply(ctx) {
  ctx.inject(['settings'], (child) => {
    child.effect(() => child.settings.configure({ auto: false }, ctx.fiber))
  })
}

export default { name, Config, apply }
