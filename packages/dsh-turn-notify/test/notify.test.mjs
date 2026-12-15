import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

import { DEFAULT_CONFIG, createTurnTracker, formatDuration, normalizeConfig, synthesizeStatusMap } from '../lib/notify-logic.js'

describe('dsh-turn-notify tracker & formatting', () => {
  it('stays silent on initial baseline snapshot', () => {
    const tracker = createTurnTracker()
    const seed = new Map([
      ['s1', { running: false, pendingInteraction: { key: 'old-k', kind: 'approval' } }],
      ['s2', { running: true }],
    ])
    const alerts = tracker.onStatusMap(seed, 1000, false, DEFAULT_CONFIG)
    assert.deepEqual(alerts, [])
  })

  it('suppresses short turns below minDurationSec and fires on long turns', () => {
    const tracker = createTurnTracker()
    tracker.onStatusMap(new Map([['s1', { running: false }]]), 1000, false, DEFAULT_CONFIG)

    // Turn 1: 4s (< 15s threshold) -> silent
    tracker.onStatusMap(new Map([['s1', { running: true }]]), 2000, false, DEFAULT_CONFIG)
    const shortAlerts = tracker.onStatusMap(new Map([['s1', { running: false }]]), 6000, false, DEFAULT_CONFIG)
    assert.equal(shortAlerts.length, 0)

    // Turn 2: 20s (>= 15s threshold) -> notify
    tracker.onStatusMap(new Map([['s1', { running: true }]]), 10000, false, DEFAULT_CONFIG)
    const longAlerts = tracker.onStatusMap(new Map([['s1', { running: false }]]), 30000, false, DEFAULT_CONFIG)
    assert.equal(longAlerts.length, 1)
    assert.equal(longAlerts[0].kind, 'complete')
    assert.equal(longAlerts[0].durationMs, 20000)
  })

  it('respects onlyWhenUnfocused gating', () => {
    const tracker = createTurnTracker()
    tracker.onStatusMap(new Map([['s1', { running: false }]]), 1000, true, DEFAULT_CONFIG)
    tracker.onStatusMap(new Map([['s1', { running: true }]]), 2000, true, DEFAULT_CONFIG)
    const focused = tracker.onStatusMap(new Map([['s1', { running: false }]]), 25000, true, { ...DEFAULT_CONFIG, onlyWhenUnfocused: true })
    assert.equal(focused.length, 0)

    tracker.onStatusMap(new Map([['s1', { running: true }]]), 30000, true, DEFAULT_CONFIG)
    const allowedFocused = tracker.onStatusMap(new Map([['s1', { running: false }]]), 50000, true, { ...DEFAULT_CONFIG, onlyWhenUnfocused: false })
    assert.equal(allowedFocused.length, 1)
  })

  it('notifies immediately on new pending approval or question and deduplicates same key', () => {
    const tracker = createTurnTracker()
    tracker.onStatusMap(new Map([['s1', { running: true }]]), 1000, false, DEFAULT_CONFIG)

    const approval1 = tracker.onStatusMap(
      new Map([['s1', { running: true, pendingInteraction: { key: 'req-1', kind: 'approval' } }]]),
      2000,
      false,
      DEFAULT_CONFIG,
    )
    assert.equal(approval1.length, 1)
    assert.equal(approval1[0].kind, 'approval')

    // Re-emitting same pending key must not spam
    const approvalDup = tracker.onStatusMap(
      new Map([['s1', { running: true, pendingInteraction: { key: 'req-1', kind: 'approval' } }]]),
      10000,
      false,
      DEFAULT_CONFIG,
    )
    assert.equal(approvalDup.length, 0)

    // Question interaction after cooldown -> fires 'question'
    const q1 = tracker.onStatusMap(
      new Map([['s1', { running: true, pendingInteraction: { key: 'q-1', kind: 'user-question' } }]]),
      15000,
      false,
      DEFAULT_CONFIG,
    )
    assert.equal(q1.length, 1)
    assert.equal(q1[0].kind, 'question')
  })

  it('enforces cooldown window across status and error events', () => {
    const tracker = createTurnTracker()
    const cfg = { ...DEFAULT_CONFIG, cooldownSec: 10 }
    const err1 = tracker.onError('s1', 'Network timeout', 10000, false, cfg)
    assert.ok(err1 && err1.kind === 'error')
    const errTooSoon = tracker.onError('s1', 'Retry failed', 15000, false, cfg)
    assert.equal(errTooSoon, null)
    const errAfterCooldown = tracker.onError('s1', 'Failed again', 21000, false, cfg)
    assert.ok(errAfterCooldown && errAfterCooldown.kind === 'error')
  })

  it('formats durations cleanly in English and Chinese and clamps config bounds', () => {
    assert.equal(formatDuration(18000, 'en-US'), '18s')
    assert.equal(formatDuration(92000, 'en-US'), '1m 32s')
    assert.equal(formatDuration(18000, 'zh-CN'), '18 秒')
    assert.equal(formatDuration(120000, 'zh-CN'), '2 分钟')

    const norm = normalizeConfig({ minDurationSec: -5, soundVolume: 999, soundStyle: 'invalid' })
    assert.equal(norm.minDurationSec, 0)
    assert.equal(norm.soundVolume, 100)
    assert.equal(norm.soundStyle, 'chime')
  })

  it('synthesizes 0.3.x running + pendingInteractions streams accurately without baseline noise', () => {
    const tracker = createTurnTracker()
    const running = new Map([['s1', false]])
    const pending = new Map([['s2', { key: 'old', kind: 'approval' }]])

    assert.deepEqual(tracker.onStatusMap(synthesizeStatusMap(running, pending), 1000, false, DEFAULT_CONFIG), [])

    running.set('s1', true)
    assert.deepEqual(tracker.onStatusMap(synthesizeStatusMap(running, pending), 2000, false, DEFAULT_CONFIG), [])

    pending.set('s1', { key: 'ask-99', kind: 'user-question' })
    const askAlerts = tracker.onStatusMap(synthesizeStatusMap(running, pending), 4000, false, DEFAULT_CONFIG)
    assert.equal(askAlerts.length, 1)
    assert.equal(askAlerts[0].kind, 'question')

    pending.delete('s1')
    running.set('s1', false)
    const doneAlerts = tracker.onStatusMap(synthesizeStatusMap(running, pending), 22000, false, DEFAULT_CONFIG)
    assert.equal(doneAlerts.length, 1)
    assert.equal(doneAlerts[0].kind, 'complete')
    assert.equal(doneAlerts[0].durationMs, 20000)
  })
})
