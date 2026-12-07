import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import {
  buildPromptMemoryBlock,
  findProjectRoot,
  normalizeProjectPath,
  parseMarkdownBullets,
  parseRememberInput,
  removeMemory,
  syncProjectMarkdownFile,
  upsertMemory,
} from '../lib/memory-store.js'

describe('dsh-project-memory store & prompt formatting', () => {
  it('finds .git root walking upward from nested subdirectories', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-mem-root-'))
    try {
      const repoRoot = path.join(tmp, 'my-repo')
      const nested = path.join(repoRoot, 'packages', 'app', 'src')
      fs.mkdirSync(path.join(repoRoot, '.git'), { recursive: true })
      fs.mkdirSync(nested, { recursive: true })
      assert.equal(findProjectRoot(nested), normalizeProjectPath(repoRoot))
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true })
    }
  })

  it('deduplicates repeated memories and enforces per-scope eviction cap', () => {
    let entries = []
    const r1 = upsertMemory(entries, {
      scope: 'global',
      category: 'preferences',
      content: 'Use tabs never',
      maxEntriesPerScope: 5,
    })
    assert.equal(r1.action, 'added')
    const r2 = upsertMemory(r1.entries, {
      scope: 'global',
      category: 'preferences',
      content: '  use   tabs  never ',
      maxEntriesPerScope: 5,
    })
    assert.equal(r2.action, 'updated')
    assert.equal(r2.entries.length, 1)

    entries = r2.entries
    for (let i = 0; i < 7; i++) {
      entries = upsertMemory(entries, {
        scope: 'global',
        category: 'pitfalls',
        content: `Pitfall #${i}`,
        maxEntriesPerScope: 5,
        now: `2026-12-07T00:00:0${i}Z`,
      }).entries
    }
    assert.equal(entries.length, 5)
  })

  it('mirrors workspace memories to .dsh/memory.md without polluting empty repos', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-mem-md-'))
    try {
      const emptyRepo = path.join(tmp, 'empty')
      fs.mkdirSync(emptyRepo, { recursive: true })
      const skipped = syncProjectMarkdownFile(emptyRepo, [])
      assert.equal(skipped, null)
      assert.equal(fs.existsSync(path.join(emptyRepo, '.dsh')), false)

      const activeRepo = path.join(tmp, 'active')
      fs.mkdirSync(activeRepo, { recursive: true })
      const added = upsertMemory([], {
        scope: activeRepo,
        category: 'architecture',
        content: 'Store settings in Config volatile fields',
      }).entries
      const mdPath = syncProjectMarkdownFile(activeRepo, added)
      assert.ok(mdPath && fs.existsSync(mdPath))
      const raw = fs.readFileSync(mdPath, 'utf8')
      assert.match(raw, /## Architecture/)
      assert.match(raw, /Store settings in Config volatile fields/)

      const bullets = parseMarkdownBullets(`${raw}\n## Pitfalls\n- Never commit secrets`)
      assert.equal(bullets.length, 2)
      assert.equal(bullets[1].category, 'pitfalls')
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true })
    }
  })

  it('enforces prompt entry/char budgets and returns empty string when nothing applies', () => {
    const emptyBlock = buildPromptMemoryBlock({
      entries: [],
      projectRoot: '/tmp/other-project',
    })
    assert.equal(emptyBlock, '')

    let entries = []
    entries = upsertMemory(entries, { scope: '/repo/a', category: 'decisions', content: 'A'.repeat(120) }).entries
    entries = upsertMemory(entries, { scope: '/repo/a', category: 'pitfalls', content: 'B'.repeat(120) }).entries
    entries = upsertMemory(entries, { scope: '/repo/b', category: 'pitfalls', content: 'OTHER REPO ONLY' }).entries
    entries = upsertMemory(entries, { scope: 'global', category: 'preferences', content: 'Global concise reply' }).entries

    const block = buildPromptMemoryBlock({
      entries,
      projectRoot: '/repo/a',
      externalMarkdown: '## Preferences\n- Manual bullet note',
      maxInjectedEntries: 4,
      maxInjectedChars: 340,
    })
    assert.ok(block.length <= 340)
    assert.doesNotMatch(block, /OTHER REPO ONLY/)
    assert.match(block, /A{20}/)
  })

  it('removes memories by id or substring query and parses /remember commands cleanly', () => {
    const res = upsertMemory([], { scope: '/repo/x', category: 'pitfalls', content: 'Avoid ps1 && chaining' })
    const removed = removeMemory(res.entries, 'chaining', '/repo/x')
    assert.equal(removed.removed.length, 1)
    assert.equal(removed.entries.length, 0)

    assert.deepEqual(parseRememberInput(''), { action: 'list' })
    assert.deepEqual(parseRememberInput('export'), { action: 'export' })
    assert.deepEqual(parseRememberInput('forget env'), { action: 'remove', query: 'env' })
    assert.deepEqual(parseRememberInput('global pitfall: watch out'), {
      action: 'save',
      scopeType: 'global',
      category: 'pitfalls',
      content: 'watch out',
    })
    assert.deepEqual(parseRememberInput('[arch] keep pure ESM'), {
      action: 'save',
      scopeType: 'project',
      category: 'architecture',
      content: 'keep pure ESM',
    })
  })
})
