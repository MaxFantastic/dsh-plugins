import test from 'node:test'
import assert from 'node:assert/strict'
import {
  DEFAULT_CONFIG,
  DUAL_MODE_MODEL,
  DUAL_MODE_PROVIDER,
  buildAutoOrchestratorPrompt,
  mergeModelCapabilities,
  resolveRoute,
} from '../lib/router.js'
import { createAutoPhaseStore } from '../lib/phase-store.js'

const SAMPLE_CONFIG = {
  plannerProvider: 'deepseek-official',
  plannerModel: 'deepseek-v4-pro',
  workerProvider: 'deepseek-official',
  workerModel: 'deepseek-flash',
  routingMode: 'plan-mode',
  auxiliaryTarget: 'worker',
}

test('plan-mode routes to planner when Plan Mode is active', () => {
  const route = resolveRoute({ config: SAMPLE_CONFIG, planModeActive: true, autoPhase: 'worker' })
  assert.deepEqual(route, {
    role: 'planner',
    provider: 'deepseek-official',
    model: 'deepseek-v4-pro',
  })
})

test('plan-mode routes to worker when Plan Mode is inactive', () => {
  const route = resolveRoute({ config: SAMPLE_CONFIG, planModeActive: false, autoPhase: 'planner' })
  assert.deepEqual(route, {
    role: 'worker',
    provider: 'deepseek-official',
    model: 'deepseek-flash',
  })
})

test('auto-orchestrator routes according to autoPhase when Plan Mode is inactive', () => {
  const autoCfg = { ...SAMPLE_CONFIG, routingMode: 'auto-orchestrator' }
  assert.equal(resolveRoute({ config: autoCfg, planModeActive: false, autoPhase: 'planner' }).role, 'planner')
  assert.equal(resolveRoute({ config: autoCfg, planModeActive: false, autoPhase: 'worker' }).role, 'worker')
})

test('Plan Mode overrides auto-orchestrator worker phase back to planner', () => {
  const autoCfg = { ...SAMPLE_CONFIG, routingMode: 'auto-orchestrator' }
  const route = resolveRoute({ config: autoCfg, planModeActive: true, autoPhase: 'worker' })
  assert.equal(route.role, 'planner')
  assert.equal(route.model, 'deepseek-v4-pro')
})

test('auxiliary requests with purpose follow auxiliaryTarget regardless of planModeActive', () => {
  const toWorker = resolveRoute({ config: SAMPLE_CONFIG, planModeActive: true, purpose: 'session-title' })
  assert.equal(toWorker.role, 'worker')
  assert.equal(toWorker.model, 'deepseek-flash')

  const toPlanner = resolveRoute({
    config: { ...SAMPLE_CONFIG, auxiliaryTarget: 'planner' },
    planModeActive: false,
    purpose: 'compaction',
  })
  assert.equal(toPlanner.role, 'planner')
  assert.equal(toPlanner.model, 'deepseek-v4-pro')
})

test('self-recursion guard rejects dual-mode as target provider', () => {
  assert.throws(
    () =>
      resolveRoute({
        config: { ...SAMPLE_CONFIG, plannerProvider: DUAL_MODE_PROVIDER, plannerModel: DUAL_MODE_MODEL },
        planModeActive: true,
      }),
    (err) => err.code === 'INVALID_ROUTE' && /recursive/i.test(err.message),
  )
  assert.throws(
    () =>
      resolveRoute({
        config: { ...SAMPLE_CONFIG, workerProvider: DUAL_MODE_PROVIDER },
        planModeActive: false,
      }),
    (err) => err.code === 'INVALID_ROUTE',
  )
})

test('missing provider or model throws INVALID_ROUTE', () => {
  assert.throws(
    () => resolveRoute({ config: { ...SAMPLE_CONFIG, workerModel: '   ' }, planModeActive: false }),
    (err) => err.code === 'INVALID_ROUTE',
  )
})

test('same planner and worker placeholder config resolves cleanly', () => {
  const route = resolveRoute({ config: DEFAULT_CONFIG, planModeActive: true })
  assert.deepEqual(route, {
    role: 'planner',
    provider: 'deepseek-official',
    model: 'deepseek-flash',
  })
})

test('mergeModelCapabilities computes conservative intersection', () => {
  const merged = mergeModelCapabilities(
    { contextWindow: 1000000, maxTokens: 64000, inputModalities: ['text'] },
    { contextWindow: 128000, maxTokens: 32000, inputModalities: ['text', 'image'] },
  )
  assert.equal(merged.provider, DUAL_MODE_PROVIDER)
  assert.equal(merged.id, DUAL_MODE_MODEL)
  assert.equal(merged.contextWindow, 128000)
  assert.equal(merged.maxTokens, 32000)
  assert.deepEqual(merged.inputModalities, ['text'])
})

test('mergeModelCapabilities handles partial or absent metadata gracefully', () => {
  const merged = mergeModelCapabilities(undefined, { contextWindow: 200000, inputModalities: ['text', 'image'] })
  assert.equal(merged.contextWindow, 200000)
  assert.equal(merged.maxTokens, undefined)
  assert.deepEqual(merged.inputModalities, ['text', 'image'])
})

test('createAutoPhaseStore tracks handoffs and resets on new user turn', () => {
  const store = createAutoPhaseStore()
  const sid = 'session-1'
  assert.equal(store.getPhase(sid), 'planner')

  store.onPreStep(sid, 10)
  assert.equal(store.getPhase(sid), 'planner')

  store.setPhase(sid, 'worker')
  assert.equal(store.getPhase(sid), 'worker')
  assert.equal(store.status(sid).handoffCount, 1)

  // Same turn continues on worker
  store.onPreStep(sid, 10)
  assert.equal(store.getPhase(sid), 'worker')

  // Escalate back to planner
  store.setPhase(sid, 'planner')
  assert.equal(store.getPhase(sid), 'planner')

  // Handoff again inside same turn
  store.setPhase(sid, 'worker')
  assert.equal(store.status(sid).handoffCount, 2)

  // New turn resets to planner and handoffCount=0
  store.onPreStep(sid, 25)
  assert.equal(store.getPhase(sid), 'planner')
  assert.equal(store.status(sid).handoffCount, 0)
})

test('buildAutoOrchestratorPrompt references correct tool for each phase', () => {
  const plannerPrompt = buildAutoOrchestratorPrompt('planner', SAMPLE_CONFIG)
  assert.match(plannerPrompt, /dual_handoff_to_worker/)
  assert.match(plannerPrompt, /deepseek-v4-pro/)

  const workerPrompt = buildAutoOrchestratorPrompt('worker', SAMPLE_CONFIG)
  assert.match(workerPrompt, /dual_escalate_to_planner/)
  assert.match(workerPrompt, /deepseek-flash/)
})
