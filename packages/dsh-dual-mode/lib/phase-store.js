/**
 * Per-session Auto-Orchestrator phase state (`planner` <-> `worker`).
 * Every new user turn resets the phase back to `planner`.
 */
export function createAutoPhaseStore() {
  const sessions = new Map()

  function ensure(sessionId) {
    if (!sessionId) return null
    let entry = sessions.get(sessionId)
    if (!entry) {
      entry = { phase: 'planner', lastTurnSeq: null, handoffCount: 0 }
      sessions.set(sessionId, entry)
    }
    return entry
  }

  return {
    getPhase(sessionId) {
      return sessions.get(sessionId)?.phase ?? 'planner'
    },

    onPreStep(sessionId, openTurnStartSeq) {
      const entry = ensure(sessionId)
      if (!entry) return 'planner'
      if (openTurnStartSeq !== null && openTurnStartSeq !== undefined && openTurnStartSeq !== entry.lastTurnSeq) {
        entry.phase = 'planner'
        entry.lastTurnSeq = openTurnStartSeq
        entry.handoffCount = 0
      }
      return entry.phase
    },

    setPhase(sessionId, nextPhase) {
      const entry = ensure(sessionId)
      if (!entry) return 'planner'
      const normalized = nextPhase === 'worker' ? 'worker' : 'planner'
      if (normalized === 'worker' && entry.phase !== 'worker') {
        entry.handoffCount += 1
      }
      entry.phase = normalized
      return entry.phase
    },

    clear(sessionId) {
      if (sessionId) sessions.delete(sessionId)
    },

    status(sessionId) {
      const entry = sessions.get(sessionId)
      return entry
        ? { phase: entry.phase, lastTurnSeq: entry.lastTurnSeq, handoffCount: entry.handoffCount }
        : { phase: 'planner', lastTurnSeq: null, handoffCount: 0 }
    },
  }
}
