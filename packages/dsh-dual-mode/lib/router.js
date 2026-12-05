export const DUAL_MODE_PROVIDER = 'dual-mode'
export const DUAL_MODE_MODEL = 'dual-mode'

export const ROUTING_MODES = ['plan-mode', 'auto-orchestrator']
export const AUX_TARGETS = ['worker', 'planner']

export const DEFAULT_CONFIG = Object.freeze({
  plannerProvider: 'deepseek-official',
  plannerModel: 'deepseek-flash',
  workerProvider: 'deepseek-official',
  workerModel: 'deepseek-flash',
  routingMode: 'plan-mode',
  auxiliaryTarget: 'worker',
})

function makeRouteError(message) {
  const err = new Error(message)
  err.code = 'INVALID_ROUTE'
  return err
}

/**
 * Resolve which backing model route (`planner` or `worker`) handles a request.
 *
 * Precedence:
 * 1. Auxiliary requests (`purpose` set) -> `config.auxiliaryTarget` (`worker` by default)
 * 2. Native Plan Mode active (`planModeActive === true`) -> `planner`
 * 3. `auto-orchestrator` mode -> `autoPhase === 'worker' ? 'worker' : 'planner'`
 * 4. Default (`plan-mode` mode outside Plan Mode) -> `worker`
 */
export function resolveRoute({ config = DEFAULT_CONFIG, planModeActive = false, autoPhase = 'planner', purpose } = {}) {
  const cfg = { ...DEFAULT_CONFIG, ...(config || {}) }
  const hasPurpose = typeof purpose === 'string' && purpose.trim().length > 0

  let role
  if (hasPurpose) {
    role = cfg.auxiliaryTarget === 'planner' ? 'planner' : 'worker'
  } else if (planModeActive === true) {
    role = 'planner'
  } else if (cfg.routingMode === 'auto-orchestrator') {
    role = autoPhase === 'worker' ? 'worker' : 'planner'
  } else {
    role = 'worker'
  }

  const provider = role === 'planner' ? cfg.plannerProvider : cfg.workerProvider
  const model = role === 'planner' ? cfg.plannerModel : cfg.workerModel

  if (typeof provider !== 'string' || !provider.trim()) {
    throw makeRouteError(`Dual-Mode ${role} provider is not configured. Configure it in Settings -> Dual-Mode.`)
  }
  if (typeof model !== 'string' || !model.trim()) {
    throw makeRouteError(`Dual-Mode ${role} model is not configured. Configure it in Settings -> Dual-Mode.`)
  }
  if (provider.trim() === DUAL_MODE_PROVIDER) {
    throw makeRouteError(
      `Dual-Mode ${role} cannot target "${DUAL_MODE_PROVIDER}" itself (recursive routing is disallowed).`,
    )
  }

  return {
    role,
    provider: provider.trim(),
    model: model.trim(),
  }
}

function positiveMin(a, b) {
  const validA = typeof a === 'number' && Number.isFinite(a) && a > 0
  const validB = typeof b === 'number' && Number.isFinite(b) && b > 0
  if (validA && validB) return Math.min(a, b)
  if (validA) return a
  if (validB) return b
  return undefined
}

/**
 * Compute conservative capability metadata for the virtual Dual-Mode model by
 * intersecting the configured Planner and Worker capabilities.
 * Matches DSH `LlmResolvedModelInfo` (`context: { contextWindow }`).
 */
export function mergeModelCapabilities(
  plannerInfo,
  workerInfo,
  provider = DUAL_MODE_PROVIDER,
  id = DUAL_MODE_MODEL,
) {
  const pCtx = plannerInfo?.context?.contextWindow ?? plannerInfo?.contextWindow
  const wCtx = workerInfo?.context?.contextWindow ?? workerInfo?.contextWindow
  const contextWindow = positiveMin(pCtx, wCtx)

  const pMod = Array.isArray(plannerInfo?.inputModalities) ? plannerInfo.inputModalities : null
  const wMod = Array.isArray(workerInfo?.inputModalities) ? workerInfo.inputModalities : null
  let inputModalities
  if (pMod && wMod) {
    const wSet = new Set(wMod)
    const intersection = pMod.filter((m) => wSet.has(m))
    inputModalities = intersection.length > 0 ? intersection : ['text']
  } else if (pMod || wMod) {
    const single = pMod || wMod
    inputModalities = single.length > 0 ? [...single] : ['text']
  }

  const merged = {
    provider: provider || DUAL_MODE_PROVIDER,
    id: id || DUAL_MODE_MODEL,
    name: 'Dual-Mode',
    systemPromptUpdate: 'in-history',
    toolUpdate: 'addition-only',
  }
  if (contextWindow !== undefined && Math.floor(contextWindow) > 0) {
    merged.context = { contextWindow: Math.floor(contextWindow) }
  }
  if (inputModalities !== undefined) merged.inputModalities = inputModalities
  return merged
}

/**
 * Build concise phase-specific orchestration instructions for Auto-Orchestrator mode.
 */
export function buildAutoOrchestratorPrompt(phase, config = DEFAULT_CONFIG) {
  const cfg = { ...DEFAULT_CONFIG, ...(config || {}) }
  const plannerDesc = `${cfg.plannerProvider}/${cfg.plannerModel}`
  const workerDesc = `${cfg.workerProvider}/${cfg.workerModel}`

  if (phase === 'worker') {
    return [
      '## Dual-Mode Execution Phase (Worker)',
      `You are currently running on the **Worker** route (\`${workerDesc}\`).`,
      '- Carry out the handed-off plan faithfully and in order, then verify your changes with real commands or checks.',
      '- Do not invent major architecture changes outside the handed-off plan.',
      '- Call `dual_escalate_to_planner` immediately if you hit a blocker, an assumption in the plan is wrong, verification fails twice, or a design decision is required.',
    ].join('\n')
  }

  return [
    '## Dual-Mode Orchestration Phase (Planner)',
    `You are currently running on the **Planner** route (\`${plannerDesc}\`); the Worker route is \`${workerDesc}\`.`,
    '- For simple questions, read-only lookups, or pure explanations, answer directly without handing off.',
    '- For multi-step edits, coding, or file modifications: first inspect the relevant files read-only, then call `dual_handoff_to_worker` with a concrete, ordered implementation and verification plan.',
    '- Once handed off, the Worker will execute the steps and can escalate back to you if blocked.',
  ].join('\n')
}
