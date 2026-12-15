/**
 * Pure turn & pending-interaction notification state machine for dsh-turn-notify.
 * Zero browser or Node runtime side effects.
 */

export const SOUND_STYLES = Object.freeze(['chime', 'glass', 'pulse'])

export const DEFAULT_CONFIG = Object.freeze({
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
})

export function normalizeConfig(raw) {
  const src = raw && typeof raw === 'object' ? raw : {}
  return {
    enabled: src.enabled !== undefined ? Boolean(src.enabled) : DEFAULT_CONFIG.enabled,
    onlyWhenUnfocused: src.onlyWhenUnfocused !== undefined ? Boolean(src.onlyWhenUnfocused) : DEFAULT_CONFIG.onlyWhenUnfocused,
    minDurationSec: Math.max(0, Number.isFinite(Number(src.minDurationSec)) ? Number(src.minDurationSec) : DEFAULT_CONFIG.minDurationSec),
    notifyOnComplete: src.notifyOnComplete !== undefined ? Boolean(src.notifyOnComplete) : DEFAULT_CONFIG.notifyOnComplete,
    notifyOnError: src.notifyOnError !== undefined ? Boolean(src.notifyOnError) : DEFAULT_CONFIG.notifyOnError,
    notifyOnApproval: src.notifyOnApproval !== undefined ? Boolean(src.notifyOnApproval) : DEFAULT_CONFIG.notifyOnApproval,
    soundEnabled: src.soundEnabled !== undefined ? Boolean(src.soundEnabled) : DEFAULT_CONFIG.soundEnabled,
    soundStyle: SOUND_STYLES.includes(src.soundStyle) ? src.soundStyle : DEFAULT_CONFIG.soundStyle,
    soundVolume: Math.min(100, Math.max(0, Number.isFinite(Number(src.soundVolume)) ? Number(src.soundVolume) : DEFAULT_CONFIG.soundVolume)),
    cooldownSec: Math.max(0, Number.isFinite(Number(src.cooldownSec)) ? Number(src.cooldownSec) : DEFAULT_CONFIG.cooldownSec),
  }
}

export function formatDuration(ms, locale = 'en') {
  const totalSec = Math.max(1, Math.round((Number(ms) || 0) / 1000))
  const zh = String(locale || '').toLowerCase().startsWith('zh')
  if (totalSec < 60) {
    return zh ? `${totalSec} 秒` : `${totalSec}s`
  }
  const mins = Math.floor(totalSec / 60)
  const secs = totalSec % 60
  if (secs === 0) {
    return zh ? `${mins} 分钟` : `${mins}m`
  }
  return zh ? `${mins} 分 ${secs} 秒` : `${mins}m ${secs}s`
}

export function createTurnTracker() {
  let initialized = false
  let lastNotifiedAt = 0
  const sessions = new Map()

  function canNotify(now, isFocused, cfg) {
    if (!cfg.enabled) return false
    if (cfg.onlyWhenUnfocused && isFocused) return false
    if (cfg.cooldownSec > 0 && lastNotifiedAt > 0 && (now - lastNotifiedAt) < cfg.cooldownSec * 1000) {
      return false
    }
    return true
  }

  function classifyPendingKind(pending) {
    const k = String(pending?.kind || '').toLowerCase()
    return k.includes('question') ? 'question' : 'approval'
  }

  function onStatusMap(statusEntries, now = Date.now(), isFocused = false, rawConfig = DEFAULT_CONFIG) {
    const cfg = normalizeConfig(rawConfig)
    const entries = Array.isArray(statusEntries)
      ? statusEntries
      : statusEntries && typeof statusEntries[Symbol.iterator] === 'function'
        ? [...statusEntries]
        : []

    if (!initialized) {
      initialized = true
      for (const [sessionId, st] of entries) {
        if (!sessionId) continue
        sessions.set(sessionId, {
          running: Boolean(st?.running),
          startedAt: st?.running ? now : null,
          lastPendingKey: st?.pendingInteraction?.key || null,
        })
      }
      return []
    }

    const alerts = []
    for (const [sessionId, st] of entries) {
      if (!sessionId) continue
      const running = Boolean(st?.running)
      const pendingKey = st?.pendingInteraction?.key || null
      let prev = sessions.get(sessionId)

      if (!prev) {
        prev = {
          running,
          startedAt: running ? now : null,
          lastPendingKey: null,
        }
        sessions.set(sessionId, prev)
      } else {
        if (!prev.running && running) {
          prev.startedAt = now
        } else if (prev.running && !running) {
          const durationMs = prev.startedAt != null ? Math.max(0, now - prev.startedAt) : 0
          prev.startedAt = null
          if (cfg.notifyOnComplete && durationMs >= cfg.minDurationSec * 1000 && canNotify(now, isFocused, cfg)) {
            lastNotifiedAt = now
            alerts.push({
              kind: 'complete',
              sessionId,
              durationMs,
            })
          }
        }
        prev.running = running
      }

      if (pendingKey && pendingKey !== prev.lastPendingKey) {
        prev.lastPendingKey = pendingKey
        const alertKind = classifyPendingKind(st.pendingInteraction)
        if (cfg.notifyOnApproval && canNotify(now, isFocused, cfg)) {
          lastNotifiedAt = now
          alerts.push({
            kind: alertKind,
            sessionId,
            durationMs: 0,
            pendingKind: String(st.pendingInteraction?.kind || alertKind),
          })
        }
      } else if (!pendingKey) {
        prev.lastPendingKey = null
      }
    }

    return alerts
  }

  function onError(sessionId, errorText, now = Date.now(), isFocused = false, rawConfig = DEFAULT_CONFIG) {
    const cfg = normalizeConfig(rawConfig)
    if (!cfg.notifyOnError || !canNotify(now, isFocused, cfg)) return null
    lastNotifiedAt = now
    return {
      kind: 'error',
      sessionId,
      errorText: String(errorText || ''),
    }
  }

  return {
    onStatusMap,
    onError,
  }
}

/**
 * Combine DSH 0.3.x running map (`api-session/status`) and pending interaction map
 * (`uiSession.pendingInteractions`) into the unified status map consumed by `onStatusMap`.
 */
export function synthesizeStatusMap(runningMap, pendingMap) {
  const combined = new Map()
  if (runningMap) {
    for (const [id, running] of runningMap) {
      if (!id) continue
      combined.set(id, { running: Boolean(running), pendingInteraction: undefined })
    }
  }
  if (pendingMap) {
    for (const [id, pending] of pendingMap) {
      if (!id) continue
      const cur = combined.get(id)
      combined.set(id, {
        running: cur ? cur.running : false,
        pendingInteraction: pending,
      })
    }
  }
  return combined
}

