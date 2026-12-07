import path from 'node:path'
import z from '@deepseek-ai/schemastery'
import { defineTool } from '@deepseek-ai/dsh-tools'
import {
  CATEGORIES,
  DEFAULT_CONFIG,
  buildPromptMemoryBlock,
  findProjectRoot,
  normalizeCategory,
  parseEntries,
  parseRememberInput,
  readExternalProjectMarkdown,
  removeMemory,
  sameScope,
  serializeEntries,
  syncProjectMarkdownFile,
  upsertMemory,
} from './lib/memory-store.js'

export const name = 'project-memory'
export const inject = ['systemPrompt']

export const Config = z.object({
  enabled: z.boolean().default(DEFAULT_CONFIG.enabled).volatile(),
  syncMarkdownFile: z.boolean().default(DEFAULT_CONFIG.syncMarkdownFile).volatile(),
  allowAgentTool: z.boolean().default(DEFAULT_CONFIG.allowAgentTool).volatile(),
  maxEntriesPerProject: z.number().default(DEFAULT_CONFIG.maxEntriesPerProject).volatile(),
  maxInjectedEntries: z.number().default(DEFAULT_CONFIG.maxInjectedEntries).volatile(),
  maxInjectedChars: z.number().default(DEFAULT_CONFIG.maxInjectedChars).volatile(),
  entriesJson: z.string().default(DEFAULT_CONFIG.entriesJson).volatile(),
})

function readField(raw, key, fallback) {
  const entry = raw?.[key]
  if (entry && typeof entry.get === 'function') {
    const val = entry.get()
    return val !== undefined ? val : fallback
  }
  return entry !== undefined ? entry : fallback
}

export function apply(ctx, config) {
  let cachedRawJson = null
  let cachedEntries = []
  let writeLock = Promise.resolve()

  function readConfig() {
    return {
      enabled: Boolean(readField(config, 'enabled', DEFAULT_CONFIG.enabled)),
      syncMarkdownFile: Boolean(readField(config, 'syncMarkdownFile', DEFAULT_CONFIG.syncMarkdownFile)),
      allowAgentTool: Boolean(readField(config, 'allowAgentTool', DEFAULT_CONFIG.allowAgentTool)),
      maxEntriesPerProject: Math.max(5, Number(readField(config, 'maxEntriesPerProject', DEFAULT_CONFIG.maxEntriesPerProject)) || DEFAULT_CONFIG.maxEntriesPerProject),
      maxInjectedEntries: Math.max(1, Number(readField(config, 'maxInjectedEntries', DEFAULT_CONFIG.maxInjectedEntries)) || DEFAULT_CONFIG.maxInjectedEntries),
      maxInjectedChars: Math.max(200, Number(readField(config, 'maxInjectedChars', DEFAULT_CONFIG.maxInjectedChars)) || DEFAULT_CONFIG.maxInjectedChars),
      entriesJson: String(readField(config, 'entriesJson', DEFAULT_CONFIG.entriesJson) ?? '[]'),
    }
  }

  function currentEntries() {
    const raw = readConfig().entriesJson
    if (raw !== cachedRawJson) {
      cachedRawJson = raw
      cachedEntries = parseEntries(raw)
    }
    return cachedEntries
  }

  function resolveSessionProjectRoot(agent) {
    const session = agent?.session
    const cwd =
      ctx.get('workingDirectory')?.get?.(session)
      || session?.header?.cwd
      || process.cwd()
    return findProjectRoot(cwd)
  }

  async function persistEntries(nextEntries, touchedProjectRoot) {
    const serialized = serializeEntries(nextEntries)
    cachedRawJson = serialized
    cachedEntries = parseEntries(serialized)

    let settingsWarning = ''
    try {
      const settingsService = ctx.get('settings')
      if (settingsService && typeof settingsService.update === 'function') {
        await settingsService.update('project-memory', { entriesJson: serialized })
      }
    } catch (err) {
      settingsWarning = ` (settings store not persisted: ${err?.message || err})`
    }

    let mdPath = null
    if (readConfig().syncMarkdownFile && touchedProjectRoot && touchedProjectRoot !== 'global') {
      try {
        mdPath = syncProjectMarkdownFile(touchedProjectRoot, cachedEntries)
      } catch {
        /* markdown mirror write failure is non-fatal */
      }
    }

    return { entries: cachedEntries, mdPath, settingsWarning }
  }

  function withWriteLock(fn) {
    const run = writeLock.then(fn, fn)
    writeLock = run.catch(() => {})
    return run
  }

  ctx.inject(['settings'], (child) => {
    child.effect(() => child.settings.configure({ auto: false }, ctx.fiber))
  })

  // System prompt injection: strictly bounded, zero overhead when empty or disabled.
  const order = Math.max(
    ctx.systemPrompt.getSectionOrder?.('PROJECT_CONTEXT') ?? 65,
    ctx.systemPrompt.getSectionOrder?.('PLAN_POLICY') ?? 60,
  )
  ctx.effect(() =>
    ctx.systemPrompt.section({
      name: 'project-memory:notes',
      order,
      interpolate: false,
      text: (context) => {
        const cfg = readConfig()
        if (!cfg.enabled) return ''
        const projectRoot = context?.agent ? resolveSessionProjectRoot(context.agent) : ''
        const externalMarkdown = projectRoot ? readExternalProjectMarkdown(projectRoot) : ''
        return buildPromptMemoryBlock({
          entries: currentEntries(),
          projectRoot,
          externalMarkdown,
          maxInjectedEntries: cfg.maxInjectedEntries,
          maxInjectedChars: cfg.maxInjectedChars,
        })
      },
    }),
  )

  // /remember slash command
  ctx.inject(['commands'], (child) => {
    child.commands.register({
      definitionId: '@maxfantastic/dsh-project-memory',
      name: 'remember',
      description: 'Save, list, forget, or export persistent project/global memories (.dsh/memory.md)',
      input: { hint: '[list | export | forget <query> | [global] [arch|pitfall|pref|decision:] <note>]' },
      handler: async ({ agent, rawInput }) => {
        const parsed = parseRememberInput(rawInput)
        const projectRoot = resolveSessionProjectRoot(agent)
        const cfg = readConfig()

        if (parsed.action === 'list') {
          const all = currentEntries()
          const projItems = projectRoot ? all.filter((e) => sameScope(e.scope, projectRoot)) : []
          const globalItems = all.filter((e) => sameScope(e.scope, 'global'))
          if (projItems.length === 0 && globalItems.length === 0) {
            return {
              kind: 'success',
              text: `No memories saved yet for "${path.basename(projectRoot) || projectRoot}" or Global.\nUse \`/remember <note>\` or \`/remember pitfall: <note>\` to add one.`,
            }
          }
          const lines = [`Project Memory (${cfg.enabled ? 'Enabled' : 'Disabled'}):`]
          if (projItems.length > 0) {
            lines.push(`\nWorkspace (${projectRoot}):`)
            for (const item of projItems) {
              lines.push(`- [${item.id}] (${item.category}${item.enabled ? '' : ', paused'}) ${item.content}`)
            }
          }
          if (globalItems.length > 0) {
            lines.push('\nGlobal:')
            for (const item of globalItems) {
              lines.push(`- [${item.id}] (${item.category}${item.enabled ? '' : ', paused'}) ${item.content}`)
            }
          }
          return { kind: 'success', text: lines.join('\n') }
        }

        if (parsed.action === 'export') {
          if (!projectRoot) {
            return { kind: 'success', text: 'No active workspace directory found to export.' }
          }
          const mdPath = syncProjectMarkdownFile(projectRoot, currentEntries())
          return {
            kind: 'success',
            text: mdPath
              ? `Exported project memories to ${mdPath}`
              : 'No workspace memories recorded yet (no .dsh/memory.md file needed).',
          }
        }

        if (parsed.action === 'remove') {
          return withWriteLock(async () => {
            const { entries, removed } = removeMemory(currentEntries(), parsed.query, projectRoot)
            if (removed.length === 0) {
              return { kind: 'success', text: `No memory matched "${parsed.query}".` }
            }
            const res = await persistEntries(entries, projectRoot)
            return {
              kind: 'success',
              text: `Removed ${removed.length} memory item(s): ${removed.map((r) => `[${r.id}] ${r.content}`).join('; ')}${res.settingsWarning}`,
            }
          })
        }

        const targetScope = parsed.scopeType === 'global' ? 'global' : (projectRoot || 'global')
        return withWriteLock(async () => {
          const { entries, entry, action } = upsertMemory(currentEntries(), {
            scope: targetScope,
            category: parsed.category,
            content: parsed.content,
            maxEntriesPerScope: cfg.maxEntriesPerProject,
          })
          const res = await persistEntries(entries, targetScope)
          return {
            kind: 'success',
            text: `${action === 'added' ? 'Saved' : 'Updated'} memory [${entry.id}] (${entry.category}, scope: ${targetScope === 'global' ? 'global' : path.basename(targetScope) || targetScope}): ${entry.content}${res.mdPath ? `\nMirrored to ${res.mdPath}` : ''}${res.settingsWarning}`,
          }
        })
      },
    })
  })

  // Optional model tool: project_memory
  ctx.inject(['tools'], (child) => {
    child.tools.register(
      defineTool({
        name: 'project_memory',
        description: 'Read, save, or remove concise persistent project or global developer memories across sessions.',
        parameters: {
          action: {
            type: 'string',
            required: true,
            enum: ['list', 'save', 'remove'],
            description: 'Operation to perform: list, save, or remove.',
          },
          scope: {
            type: 'string',
            enum: ['project', 'global'],
            description: 'Memory scope (defaults to project).',
          },
          category: {
            type: 'string',
            enum: CATEGORIES,
            description: 'Category for saved memory: architecture, pitfalls, preferences, or decisions.',
          },
          content: {
            type: 'string',
            description: 'Concise factual memory statement to save (for action=save).',
          },
          id: {
            type: 'string',
            description: 'Memory ID or search query to remove (for action=remove).',
          },
        },
        output: {
          schema: {
            type: 'object',
            additionalProperties: false,
            properties: {
              ok: { type: 'boolean', required: true },
              action: { type: 'string', required: true },
              message: { type: 'string', required: true },
              count: { type: 'number', required: true },
            },
          },
          render: (_args, value) => [{ type: 'text', text: value.message }],
        },
        execute: async (args, exec) => {
          const cfg = readConfig()
          const action = String(args?.action || 'list')
          if (!cfg.enabled || !cfg.allowAgentTool) {
            return {
              ok: false,
              action,
              message: 'project_memory tool is currently disabled in Settings -> Project Memory.',
              count: 0,
            }
          }

          const projectRoot = resolveSessionProjectRoot(exec?.agent)
          if (action === 'list') {
            const all = currentEntries()
            const visible = all.filter(
              (e) => e.enabled && (sameScope(e.scope, 'global') || (projectRoot && sameScope(e.scope, projectRoot))),
            )
            const msg = visible.length === 0
              ? 'No persistent memories recorded for this workspace.'
              : visible.map((e) => `- [${e.id}] (${sameScope(e.scope, 'global') ? 'global' : 'project'}/${e.category}) ${e.content}`).join('\n')
            return { ok: true, action: 'list', message: msg, count: visible.length }
          }

          if (action === 'save') {
            const content = String(args?.content || '').trim()
            if (!content) {
              return { ok: false, action: 'save', message: 'content is required for action=save.', count: 0 }
            }
            const targetScope = args?.scope === 'global' ? 'global' : (projectRoot || 'global')
            const category = normalizeCategory(args?.category)
            return withWriteLock(async () => {
              const { entries, entry, action: upsertAction } = upsertMemory(currentEntries(), {
                scope: targetScope,
                category,
                content,
                maxEntriesPerScope: cfg.maxEntriesPerProject,
              })
              await persistEntries(entries, targetScope)
              return {
                ok: true,
                action: 'save',
                message: `${upsertAction === 'added' ? 'Saved' : 'Updated'} [${entry.id}] (${entry.category}): ${entry.content}`,
                count: entries.length,
              }
            })
          }

          if (action === 'remove') {
            const query = String(args?.id || args?.content || '').trim()
            if (!query) {
              return { ok: false, action: 'remove', message: 'id or content query is required for action=remove.', count: 0 }
            }
            return withWriteLock(async () => {
              const { entries, removed } = removeMemory(currentEntries(), query, projectRoot)
              if (removed.length === 0) {
                return { ok: false, action: 'remove', message: `No memory matched "${query}".`, count: entries.length }
              }
              await persistEntries(entries, projectRoot)
              return {
                ok: true,
                action: 'remove',
                message: `Removed ${removed.length} memory entry(s).`,
                count: entries.length,
              }
            })
          }

          return { ok: false, action, message: `Unsupported action "${action}".`, count: 0 }
        },
      }),
    )
  })
}

export default { name, inject, Config, apply }
