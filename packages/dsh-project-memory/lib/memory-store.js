/**
 * Transparent workspace & global memory store, Markdown sync, and prompt budget formatter.
 * Zero external dependencies.
 */
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

export const CATEGORIES = Object.freeze(['architecture', 'pitfalls', 'preferences', 'decisions'])

export const CATEGORY_TITLES = Object.freeze({
  architecture: 'Architecture',
  pitfalls: 'Pitfalls',
  preferences: 'Preferences',
  decisions: 'Decisions',
})

export const DEFAULT_CONFIG = Object.freeze({
  enabled: true,
  syncMarkdownFile: true,
  allowAgentTool: true,
  maxEntriesPerProject: 40,
  maxInjectedEntries: 25,
  maxInjectedChars: 4000,
  entriesJson: '[]',
})

const ROOT_MARKERS = ['.git', 'package.json', 'pnpm-workspace.yaml', 'pyproject.toml', 'Cargo.toml']

/**
 * Normalize a project path consistently for storage & comparison.
 */
export function normalizeProjectPath(rawPath) {
  const input = String(rawPath || '').trim()
  if (!input || input.toLowerCase() === 'global') return 'global'
  const resolved = path.resolve(input)
  let sl = resolved.replace(/\\/g, '/')
  if (sl.length > 1 && !/^[A-Za-z]:\/$/.test(sl)) {
    sl = sl.replace(/\/+$/, '')
  }
  return sl
}

export function scopeKey(rawScope) {
  const norm = normalizeProjectPath(rawScope)
  if (norm === 'global') return 'global'
  if (process.platform === 'win32' || /^[A-Za-z]:\//.test(norm)) {
    return norm.toLowerCase()
  }
  return norm
}

export function sameScope(a, b) {
  return scopeKey(a) === scopeKey(b)
}

/**
 * Walk upward from cwd to locate the workspace project root (.git preferred).
 */
export function findProjectRoot(cwd) {
  const start = String(cwd || '').trim()
  if (!start) return ''
  let current = path.resolve(start)
  try {
    if (fs.existsSync(current) && fs.statSync(current).isFile()) {
      current = path.dirname(current)
    }
  } catch {
    /* keep resolved directory */
  }

  let fallbackMarkerDir = ''
  while (true) {
    try {
      if (fs.existsSync(path.join(current, '.git'))) {
        return normalizeProjectPath(current)
      }
      if (!fallbackMarkerDir) {
        for (const marker of ROOT_MARKERS) {
          if (marker === '.git') continue
          if (fs.existsSync(path.join(current, marker))) {
            fallbackMarkerDir = normalizeProjectPath(current)
            break
          }
        }
      }
    } catch {
      /* ignore inaccessible parent directories */
    }
    const parent = path.dirname(current)
    if (parent === current) break
    current = parent
  }

  return fallbackMarkerDir || normalizeProjectPath(start)
}

export function normalizeCategory(raw) {
  const val = String(raw || '').trim().toLowerCase()
  if (val === 'arch' || val === 'architecture') return 'architecture'
  if (val === 'pitfall' || val === 'pitfalls' || val === 'bug' || val === 'bugs') return 'pitfalls'
  if (val === 'pref' || val === 'prefs' || val === 'preference' || val === 'preferences' || val === 'style') return 'preferences'
  if (val === 'decision' || val === 'decisions' || val === 'adr') return 'decisions'
  return 'preferences'
}

function makeShortId() {
  return `mem_${crypto.randomBytes(4).toString('hex')}`
}

export function parseEntries(entriesJson) {
  let rawList
  if (Array.isArray(entriesJson)) {
    rawList = entriesJson
  } else if (typeof entriesJson === 'string') {
    const trimmed = entriesJson.trim()
    if (!trimmed) return []
    try {
      rawList = JSON.parse(trimmed)
    } catch {
      return []
    }
  } else {
    return []
  }
  if (!Array.isArray(rawList)) return []

  const seenIds = new Set()
  const out = []
  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue
    const content = String(item.content || '').trim()
    if (!content) continue
    let id = String(item.id || '').trim() || makeShortId()
    while (seenIds.has(id)) id = makeShortId()
    seenIds.add(id)
    const nowIso = new Date().toISOString()
    out.push({
      id,
      scope: normalizeProjectPath(item.scope || 'global'),
      category: normalizeCategory(item.category),
      content,
      enabled: item.enabled !== false,
      createdAt: typeof item.createdAt === 'string' && item.createdAt ? item.createdAt : nowIso,
      updatedAt: typeof item.updatedAt === 'string' && item.updatedAt ? item.updatedAt : nowIso,
    })
  }
  return out
}

export function serializeEntries(entries) {
  return JSON.stringify(parseEntries(entries))
}

function normalizeContentKey(text) {
  return String(text || '').trim().replace(/\s+/g, ' ').toLowerCase()
}

/**
 * Add or deduplicate a memory entry within (scope, category) and enforce per-scope cap.
 */
export function upsertMemory(existingEntries, input) {
  const list = parseEntries(existingEntries)
  const scope = normalizeProjectPath(input?.scope || 'global')
  const category = normalizeCategory(input?.category)
  const content = String(input?.content || '').trim()
  if (!content) {
    throw new Error('Memory content cannot be empty.')
  }
  const maxEntriesPerScope = Math.max(5, Number(input?.maxEntriesPerScope) || DEFAULT_CONFIG.maxEntriesPerProject)
  const nowIso = typeof input?.now === 'string' ? input.now : new Date().toISOString()
  const contentKey = normalizeContentKey(content)

  const dupIdx = list.findIndex(
    (e) => sameScope(e.scope, scope) && e.category === category && normalizeContentKey(e.content) === contentKey,
  )

  if (dupIdx !== -1) {
    const updated = {
      ...list[dupIdx],
      content,
      enabled: input?.enabled !== undefined ? Boolean(input.enabled) : true,
      updatedAt: nowIso,
    }
    const next = list.slice()
    next[dupIdx] = updated
    return { entries: next, entry: updated, action: 'updated' }
  }

  const entry = {
    id: makeShortId(),
    scope,
    category,
    content,
    enabled: input?.enabled !== false,
    createdAt: nowIso,
    updatedAt: nowIso,
  }

  let next = [...list, entry]
  const scopeEntries = next.filter((e) => sameScope(e.scope, scope))
  if (scopeEntries.length > maxEntriesPerScope) {
    const excess = scopeEntries.length - maxEntriesPerScope
    const victims = scopeEntries
      .filter((e) => e.id !== entry.id)
      .sort((a, b) => {
        if (a.enabled !== b.enabled) return a.enabled ? 1 : -1
        return String(a.updatedAt).localeCompare(String(b.updatedAt))
      })
      .slice(0, excess)
      .map((v) => v.id)
    const victimSet = new Set(victims)
    next = next.filter((e) => !victimSet.has(e.id))
  }

  return { entries: next, entry, action: 'added' }
}

/**
 * Remove a memory by exact ID or substring match within an optional scope.
 */
export function removeMemory(existingEntries, idOrQuery, scopeFilter) {
  const list = parseEntries(existingEntries)
  const q = String(idOrQuery || '').trim()
  if (!q) return { entries: list, removed: [] }

  const exactMatch = list.find((e) => e.id === q)
  if (exactMatch) {
    return {
      entries: list.filter((e) => e.id !== q),
      removed: [exactMatch],
    }
  }

  const lowerQ = q.toLowerCase()
  const removed = []
  const kept = []
  for (const e of list) {
    const inScope = !scopeFilter || sameScope(e.scope, scopeFilter) || sameScope(e.scope, 'global')
    if (inScope && e.content.toLowerCase().includes(lowerQ)) {
      removed.push(e)
    } else {
      kept.push(e)
    }
  }
  return { entries: kept, removed }
}

/**
 * Render clean human-editable Markdown for <projectRoot>/.dsh/memory.md.
 */
export function renderMarkdownDocument(projectEntries, projectLabel = '') {
  const enabledList = parseEntries(projectEntries).filter((e) => e.enabled)
  const lines = [
    '# Project Memory',
    '',
    `> Managed by \`dsh-project-memory\`${projectLabel ? ` for \`${projectLabel}\`` : ''}.`,
    '> You may also add manual `- ...` bullets below any section heading; active items are injected into DSH sessions.',
    '',
  ]

  for (const cat of CATEGORIES) {
    const title = CATEGORY_TITLES[cat]
    const items = enabledList.filter((e) => e.category === cat)
    lines.push(`## ${title}`)
    if (items.length === 0) {
      lines.push('_None recorded._')
    } else {
      for (const item of items) {
        lines.push(`- ${item.content} <!-- ${item.id} -->`)
      }
    }
    lines.push('')
  }

  return lines.join('\n')
}

/**
 * Extract manual bullets from an existing .dsh/memory.md so hand-edited notes are also honored.
 */
export function parseMarkdownBullets(markdownText) {
  if (typeof markdownText !== 'string' || !markdownText.trim()) return []
  let activeCategory = 'preferences'
  const out = []
  for (const rawLine of markdownText.split(/\r?\n/)) {
    const line = rawLine.trim()
    const heading = /^##\s+(.+)$/.exec(line)
    if (heading) {
      activeCategory = normalizeCategory(heading[1])
      continue
    }
    const bullet = /^[-*]\s+(.+)$/.exec(line)
    if (bullet) {
      const cleaned = bullet[1].replace(/\s*<!--\s*mem_[a-f0-9]+\s*-->\s*$/i, '').trim()
      if (cleaned && cleaned !== '_None recorded._') {
        out.push({ category: activeCategory, content: cleaned })
      }
    }
  }
  return out
}

/**
 * Atomically mirror a project's memories to <projectRoot>/.dsh/memory.md.
 * Never creates .dsh/ in an empty project unless the file already exists.
 */
export function syncProjectMarkdownFile(projectRoot, allEntries) {
  const normRoot = normalizeProjectPath(projectRoot)
  if (!normRoot || normRoot === 'global') return null
  if (!fs.existsSync(normRoot)) return null

  const projectEntries = parseEntries(allEntries).filter((e) => sameScope(e.scope, normRoot))
  const dshDir = path.join(normRoot, '.dsh')
  const mdPath = path.join(dshDir, 'memory.md')
  const alreadyExists = fs.existsSync(mdPath)

  if (projectEntries.length === 0 && !alreadyExists) {
    return null
  }

  fs.mkdirSync(dshDir, { recursive: true })
  const label = path.basename(normRoot) || normRoot
  const content = renderMarkdownDocument(projectEntries, label)
  const tmpPath = `${mdPath}.tmp-${process.pid}`
  fs.writeFileSync(tmpPath, content, 'utf8')
  fs.renameSync(tmpPath, mdPath)
  return mdPath
}

/**
 * Read external bullets from <projectRoot>/.dsh/memory.md if present.
 */
export function readExternalProjectMarkdown(projectRoot) {
  const normRoot = normalizeProjectPath(projectRoot)
  if (!normRoot || normRoot === 'global') return ''
  const mdPath = path.join(normRoot, '.dsh', 'memory.md')
  try {
    if (fs.existsSync(mdPath) && fs.statSync(mdPath).isFile()) {
      return fs.readFileSync(mdPath, 'utf8')
    }
  } catch {
    /* ignore unreadable file */
  }
  return ''
}

/**
 * Build a concise, strictly budgeted memory section for DSH systemPrompt.
 * Returns '' when there are no applicable memories (zero prompt bloat).
 */
export function buildPromptMemoryBlock({
  entries,
  projectRoot = '',
  externalMarkdown = '',
  maxInjectedEntries = DEFAULT_CONFIG.maxInjectedEntries,
  maxInjectedChars = DEFAULT_CONFIG.maxInjectedChars,
}) {
  const parsed = parseEntries(entries).filter((e) => e.enabled)
  const normRoot = projectRoot ? normalizeProjectPath(projectRoot) : ''

  const globalItems = parsed.filter((e) => sameScope(e.scope, 'global'))
  const projectItems = normRoot && normRoot !== 'global'
    ? parsed.filter((e) => sameScope(e.scope, normRoot))
    : []

  const knownKeys = new Set(projectItems.map((e) => `${e.category}::${normalizeContentKey(e.content)}`))
  const extraMdItems = []
  for (const b of parseMarkdownBullets(externalMarkdown)) {
    const key = `${b.category}::${normalizeContentKey(b.content)}`
    if (!knownKeys.has(key)) {
      knownKeys.add(key)
      extraMdItems.push({ scope: normRoot || 'project', category: b.category, content: b.content })
    }
  }

  const combinedProject = [...projectItems, ...extraMdItems]
  if (combinedProject.length === 0 && globalItems.length === 0) {
    return ''
  }

  const entryBudget = Math.max(1, Number(maxInjectedEntries) || DEFAULT_CONFIG.maxInjectedEntries)
  const charBudget = Math.max(200, Number(maxInjectedChars) || DEFAULT_CONFIG.maxInjectedChars)

  const header = [
    '# Persistent Project Memory',
    'Treat these user-curated notes as authoritative workspace and preference context unless explicitly overridden in the current request.',
  ]
  const lines = [...header]
  let totalChars = lines.join('\n').length
  let added = 0

  function appendSection(title, items) {
    if (items.length === 0 || added >= entryBudget) return
    const sectionHeader = `\n## ${title}`
    if (totalChars + sectionHeader.length + 24 > charBudget) return
    let sectionHasItem = false
    for (const item of items) {
      if (added >= entryBudget) break
      const line = `- [${CATEGORY_TITLES[item.category] || 'Note'}] ${item.content}`
      const needed = (sectionHasItem ? 0 : sectionHeader.length) + 1 + line.length
      if (totalChars + needed > charBudget) break
      if (!sectionHasItem) {
        lines.push(sectionHeader)
        totalChars += sectionHeader.length
        sectionHasItem = true
      }
      lines.push(line)
      totalChars += 1 + line.length
      added++
    }
  }

  const projectLabel = normRoot ? path.basename(normRoot) || normRoot : 'Current Workspace'
  appendSection(`Workspace (${projectLabel})`, combinedProject)
  appendSection('Global User Preferences', globalItems)

  return added > 0 ? lines.join('\n') : ''
}

/**
 * Parse `/remember ...` subcommands cleanly.
 */
export function parseRememberInput(rawInput) {
  const trimmed = String(rawInput || '').trim()
  if (!trimmed || trimmed.toLowerCase() === 'list') {
    return { action: 'list' }
  }
  if (trimmed.toLowerCase() === 'export') {
    return { action: 'export' }
  }
  const forgetMatch = /^(?:forget|remove|rm|delete|del)\s+(.+)$/i.exec(trimmed)
  if (forgetMatch) {
    return { action: 'remove', query: forgetMatch[1].trim() }
  }

  let rest = trimmed
  let scopeType = 'project'
  const globalPrefix = /^global(?::|\s+)\s*(.+)$/i.exec(rest)
  if (globalPrefix) {
    scopeType = 'global'
    rest = globalPrefix[1].trim()
  }

  let category = 'preferences'
  const catPrefix = /^(arch|architecture|pitfall|pitfalls|pref|prefs|preference|preferences|decision|decisions)\s*:\s*(.+)$/i.exec(rest)
  if (catPrefix) {
    category = normalizeCategory(catPrefix[1])
    rest = catPrefix[2].trim()
  } else {
    const bracketPrefix = /^\[(arch|architecture|pitfall|pitfalls|pref|prefs|preference|preferences|decision|decisions)\]\s*(.+)$/i.exec(rest)
    if (bracketPrefix) {
      category = normalizeCategory(bracketPrefix[1])
      rest = bracketPrefix[2].trim()
    }
  }

  return {
    action: 'save',
    scopeType,
    category,
    content: rest,
  }
}
