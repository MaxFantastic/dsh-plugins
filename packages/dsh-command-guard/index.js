import z from '@deepseek-ai/schemastery'
import {
  DEFAULT_ALLOW_RULES,
  DEFAULT_CONFIG,
  DEFAULT_DENY_RULES,
  DEFAULT_PROTECTED_PATHS,
  EDIT_TOOL_NAMES,
  evaluateToolCall,
  extractTargetPaths,
} from './lib/rules.js'
import { formatVerificationReport, runPostEditVerification } from './lib/verifier.js'

export const name = 'command-guard'
export const inject = ['tools']

export const Config = z.object({
  enabled: z.boolean().default(DEFAULT_CONFIG.enabled).volatile(),
  autoApproveReadOnly: z.boolean().default(DEFAULT_CONFIG.autoApproveReadOnly).volatile(),
  blockDangerousCommands: z.boolean().default(DEFAULT_CONFIG.blockDangerousCommands).volatile(),
  protectSensitivePaths: z.boolean().default(DEFAULT_CONFIG.protectSensitivePaths).volatile(),
  allowRulesText: z.string().default(DEFAULT_ALLOW_RULES).volatile(),
  denyRulesText: z.string().default(DEFAULT_DENY_RULES).volatile(),
  protectedPathsText: z.string().default(DEFAULT_PROTECTED_PATHS).volatile(),
  postEditVerify: z.boolean().default(DEFAULT_CONFIG.postEditVerify).volatile(),
  postEditMode: z.union(['append', 'block']).default(DEFAULT_CONFIG.postEditMode).volatile(),
  customVerifyCommand: z.string().default(DEFAULT_CONFIG.customVerifyCommand).volatile(),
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
  const stats = {
    allowed: 0,
    denied: 0,
    postEditChecks: 0,
    postEditFailures: 0,
  }

  function readConfig() {
    return {
      enabled: Boolean(readField(config, 'enabled', DEFAULT_CONFIG.enabled)),
      autoApproveReadOnly: Boolean(readField(config, 'autoApproveReadOnly', DEFAULT_CONFIG.autoApproveReadOnly)),
      blockDangerousCommands: Boolean(readField(config, 'blockDangerousCommands', DEFAULT_CONFIG.blockDangerousCommands)),
      protectSensitivePaths: Boolean(readField(config, 'protectSensitivePaths', DEFAULT_CONFIG.protectSensitivePaths)),
      allowRulesText: String(readField(config, 'allowRulesText', DEFAULT_ALLOW_RULES) ?? ''),
      denyRulesText: String(readField(config, 'denyRulesText', DEFAULT_DENY_RULES) ?? ''),
      protectedPathsText: String(readField(config, 'protectedPathsText', DEFAULT_PROTECTED_PATHS) ?? ''),
      postEditVerify: Boolean(readField(config, 'postEditVerify', DEFAULT_CONFIG.postEditVerify)),
      postEditMode: readField(config, 'postEditMode', DEFAULT_CONFIG.postEditMode) === 'block' ? 'block' : 'append',
      customVerifyCommand: String(readField(config, 'customVerifyCommand', DEFAULT_CONFIG.customVerifyCommand) ?? ''),
    }
  }

  ctx.inject(['settings'], (child) => {
    child.effect(() => child.settings.configure({ auto: false }, ctx.fiber))
  })

  // Monotonic hard-deny safety net: cannot be overridden back to allow by peer listeners.
  if (typeof ctx.tools.guard === 'function') {
    ctx.effect(() =>
      ctx.tools.guard((exec) => {
        const cfg = readConfig()
        const verdict = evaluateToolCall(exec?.name, exec?.arguments, cfg)
        if (verdict.decision === 'deny') {
          return { reason: verdict.reason }
        }
        return undefined
      }),
    )
  }

  // Pre-execute policy waterfall: fast deny, read-only auto-allow, or defer downstream.
  ctx.effect(() =>
    ctx.on(
      'tools/pre-execute',
      async (exec, next) => {
        const cfg = readConfig()
        const verdict = evaluateToolCall(exec?.name, exec?.arguments, cfg)
        if (verdict.decision === 'deny') {
          stats.denied++
          return { kind: 'deny', reason: verdict.reason }
        }
        if (verdict.decision === 'allow') {
          const downstream = await next()
          if (downstream?.kind === 'deny' || downstream?.kind === 'cancel') {
            return downstream
          }
          stats.allowed++
          return { kind: 'allow' }
        }
        return next()
      },
      { prepend: true },
    ),
  )

  // Post-execute verification hook: checks edited files (.js/.mjs/.cjs/.json/.py + optional command).
  ctx.effect(() =>
    ctx.on('tools/post-execute', async (exec, result, next) => {
      const upstream = await next()
      const cfg = readConfig()
      if (!cfg.enabled || !cfg.postEditVerify) return upstream
      if (result?.isError || upstream?.kind === 'block') return upstream
      if (!EDIT_TOOL_NAMES.includes(exec?.name)) return upstream

      const paths = extractTargetPaths(exec.name, exec.arguments)
      if (paths.length === 0) return upstream

      const session = exec?.agent?.session
      const cwd =
        ctx.get('workingDirectory')?.get?.(session)
        || session?.header?.cwd
        || process.cwd()

      const report = await runPostEditVerification(paths, cwd, cfg, exec?.signal)
      stats.postEditChecks += report.checkedCount
      if (!report.failures.length) return upstream

      stats.postEditFailures += report.failures.length
      const text = formatVerificationReport(report)

      if (cfg.postEditMode === 'block') {
        return {
          kind: 'block',
          feedback: [{ type: 'text', text }],
        }
      }

      const baseContent = Array.isArray(upstream?.content)
        ? upstream.content
        : Array.isArray(result?.content)
          ? result.content
          : []
      return {
        kind: 'accept',
        content: [...baseContent, { type: 'text', text: `\n\n${text}` }],
      }
    }),
  )

  // Optional /guard slash command for inspecting rules and dry-running expressions.
  ctx.inject(['commands'], (child) => {
    child.commands.register({
      definitionId: '@maxfantastic/dsh-command-guard',
      name: 'guard',
      description: 'Inspect Command Guard status or dry-run a command/path rule test',
      input: { hint: '[status | test <command>]' },
      handler: ({ rawInput }) => {
        const trimmed = String(rawInput || '').trim()
        const cfg = readConfig()
        if (trimmed.toLowerCase().startsWith('test ')) {
          const sample = trimmed.slice(5).trim()
          const resShell = evaluateToolCall('bash', { command: sample }, cfg)
          const resFile = evaluateToolCall('read', { file_path: sample }, cfg)
          return {
            kind: 'success',
            text: [
              `Command Guard dry-run for: ${sample}`,
              `- Shell (bash/pwsh): ${resShell.decision.toUpperCase()} [${resShell.category}] — ${resShell.reason}`,
              `- File access (read/edit): ${resFile.decision.toUpperCase()} [${resFile.category}] — ${resFile.reason}`,
            ].join('\n'),
          }
        }
        return {
          kind: 'success',
          text: [
            `Command Guard status: ${cfg.enabled ? 'ENABLED' : 'DISABLED'}`,
            `- Auto-allow read-only shell: ${cfg.autoApproveReadOnly}`,
            `- Block high-risk commands: ${cfg.blockDangerousCommands}`,
            `- Protect sensitive paths: ${cfg.protectSensitivePaths}`,
            `- Post-edit auto-verify: ${cfg.postEditVerify} (mode: ${cfg.postEditMode})`,
            `- Session metrics: ${stats.allowed} auto-allowed, ${stats.denied} blocked, ${stats.postEditChecks} file checks (${stats.postEditFailures} issues)`,
          ].join('\n'),
        }
      },
    })
  })
}

export default { name, inject, Config, apply }
