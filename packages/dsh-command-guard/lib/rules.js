/**
 * Pure rule evaluation engine for dsh-command-guard.
 * Zero external dependencies; shared by host index.js and test suite.
 */

export const SHELL_TOOL_NAMES = Object.freeze(['bash', 'pwsh'])
export const FILE_TOOL_NAMES = Object.freeze(['read', 'write', 'edit', 'apply_patch', 'str_replace_editor'])
export const EDIT_TOOL_NAMES = Object.freeze(['write', 'edit', 'apply_patch', 'str_replace_editor'])

export const DEFAULT_ALLOW_RULES = [
  '# Read-only checks & tests (prefix or /regex/)',
  'npm test',
  'pnpm test',
  'vitest run',
  'jest --passWithNoTests',
  'pytest',
  'cargo check',
  'go test',
].join('\n')

export const DEFAULT_DENY_RULES = [
  '# Custom deny patterns (substring or /regex/flags)',
  'git push --force',
  'git reset --hard',
].join('\n')

export const DEFAULT_PROTECTED_PATHS = [
  '# Extra sensitive filenames or regex patterns',
  '.env',
  '.credentials.yaml',
  '.credentials.yml',
  'id_rsa',
  'id_ed25519',
].join('\n')

export const DEFAULT_CONFIG = Object.freeze({
  enabled: true,
  autoApproveReadOnly: true,
  blockDangerousCommands: true,
  protectSensitivePaths: true,
  allowRulesText: DEFAULT_ALLOW_RULES,
  denyRulesText: DEFAULT_DENY_RULES,
  protectedPathsText: DEFAULT_PROTECTED_PATHS,
  postEditVerify: true,
  postEditMode: 'append',
  customVerifyCommand: '',
})

const SAFE_ENV_ALLOW_BASENAMES = new Set([
  '.env.example',
  '.env.sample',
  '.env.template',
  '.env.schema',
  '.env.dist',
])

const BUILTIN_SENSITIVE_RULES = [
  {
    id: 'dotenv',
    label: '.env secrets file',
    test(normalizedPath, base) {
      if (SAFE_ENV_ALLOW_BASENAMES.has(base)) return false
      return base === '.env' || base.startsWith('.env.')
    },
  },
  {
    id: 'dsh-credentials',
    label: '.credentials.yaml / .credentials.yml',
    test(normalizedPath, base) {
      return base === '.credentials.yaml' || base === '.credentials.yml'
    },
  },
  {
    id: 'ssh-private-key',
    label: 'SSH private key / .ssh directory',
    test(normalizedPath, base) {
      if (base.endsWith('.pub')) return false
      if (['id_rsa', 'id_ed25519', 'id_dsa', 'id_ecdsa'].includes(base)) return true
      return /(?:^|\/)\.ssh(?:\/|$)/.test(normalizedPath)
    },
  },
  {
    id: 'cloud-auth-rc',
    label: 'Cloud or package manager credentials (.aws, .npmrc, .pypirc, .netrc)',
    test(normalizedPath, base) {
      if (/(?:^|\/)\.aws\/credentials$/.test(normalizedPath)) return true
      return ['.npmrc', '.pypirc', '.netrc', '.git-credentials'].includes(base)
    },
  },
  {
    id: 'private-key-ext',
    label: 'Private key / certificate (*.pem, *.key, *.p12, *.pfx)',
    test(_normalizedPath, base) {
      return /\.(pem|key|p12|pfx)$/.test(base)
    },
  },
  {
    id: 'secrets-json-yaml',
    label: 'Secrets / service-account config',
    test(_normalizedPath, base) {
      return (
        base === 'secrets.yaml'
        || base === 'secrets.yml'
        || base === 'secrets.json'
        || /^service-account.*\.json$/.test(base)
      )
    },
  },
]

const BUILTIN_DANGEROUS_PATTERNS = [
  {
    id: 'rm-rf-root-or-home',
    label: 'Recursive force delete on root, home, or wildcard',
    regex: /\brm\s+(?:-[a-zA-Z]*r[a-zA-Z]*f[a-zA-Z]*|-[a-zA-Z]*f[a-zA-Z]*r[a-zA-Z]*|--recursive\b.*--force|--force\b.*--recursive)\s+(?:\/(?:\s|$|\*)|~(?:\/|\s|$)|\*|[a-zA-Z]:\\(?:\s|$|\*)|\$HOME\b)/i,
  },
  {
    id: 'powershell-remove-item-root',
    label: 'PowerShell recursive force Remove-Item on root or drive',
    regex: /\bRemove-Item\b.*\b-Recurse\b.*\b-Force\b.*(?:[a-zA-Z]:\\(?:\s|$)|~\b|\/(?:\s|$))/i,
  },
  {
    id: 'git-force-push',
    label: 'git push --force / -f',
    regex: /\bgit\s+push\b(?:[^\n;]*\s)(?:--force(?!-with-lease)|-f)(?:\s|$)/i,
  },
  {
    id: 'git-reset-hard',
    label: 'git reset --hard',
    regex: /\bgit\s+reset\b(?:[^\n;]*\s)--hard(?:\s|$)/i,
  },
  {
    id: 'git-clean-fdx',
    label: 'git clean -f/-fd/-fdx',
    regex: /\bgit\s+clean\b(?:[^\n;]*\s)-[a-zA-Z]*f/i,
  },
  {
    id: 'disk-format-dd',
    label: 'Filesystem format / raw disk write (mkfs / format / dd if=)',
    regex: /\b(?:mkfs(?:\.[a-z0-9]+)?|dd\s+if=|format\s+[a-zA-Z]:)\b/i,
  },
  {
    id: 'system-power',
    label: 'System shutdown or reboot',
    regex: /\b(?:shutdown|reboot|halt|poweroff|Stop-Computer|Restart-Computer)\b/i,
  },
  {
    id: 'sql-destructive',
    label: 'Destructive SQL statement (DROP DATABASE / DROP TABLE / TRUNCATE)',
    regex: /\b(?:DROP\s+(?:DATABASE|SCHEMA|TABLE)|TRUNCATE\s+TABLE)\b/i,
  },
  {
    id: 'curl-wget-pipe-shell',
    label: 'Remote script piped directly to shell (curl/wget | sh)',
    regex: /\b(?:curl|wget)\b[^\n|]*\|\s*(?:sh|bash|zsh|pwsh|powershell)\b/i,
  },
  {
    id: 'powershell-iex-irm',
    label: 'PowerShell remote download & execute (iex / irm)',
    regex: /\b(?:iex|Invoke-Expression)\b[^\n;]*(?:\birm\b|\biwr\b|\bInvoke-WebRequest\b|\bInvoke-RestMethod\b)/i,
  },
  {
    id: 'chmod-777-root',
    label: 'Recursive chmod 777 on root',
    regex: /\bchmod\s+-R\s+777\s+\/(?:\s|$)/i,
  },
]

/**
 * Parse multiline user rules supporting plain text prefixes/substrings and /regex/flags.
 */
export function parseRuleLines(text) {
  if (typeof text !== 'string' || !text.trim()) return []
  const out = []
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    if (line.startsWith('/') && line.lastIndexOf('/') > 0) {
      const lastSlash = line.lastIndexOf('/')
      const pattern = line.slice(1, lastSlash)
      const flagsRaw = line.slice(lastSlash + 1)
      const flags = flagsRaw.replace(/g/g, '')
      try {
        out.push({ kind: 'regex', raw: line, regex: new RegExp(pattern, flags || 'i') })
        continue
      } catch {
        /* Invalid user regex falls back to literal matcher rather than crashing plugin */
      }
    }
    out.push({ kind: 'literal', raw: line, lower: line.toLowerCase() })
  }
  return out
}

function matchRuleEntry(rule, text, { prefixOnly = false } = {}) {
  if (!text) return false
  if (rule.kind === 'regex') {
    rule.regex.lastIndex = 0
    return rule.regex.test(text)
  }
  const lowerText = text.trim().toLowerCase()
  if (prefixOnly) {
    return (
      lowerText === rule.lower
      || lowerText.startsWith(rule.lower + ' ')
      || lowerText.startsWith(rule.lower + '\t')
    )
  }
  return lowerText.includes(rule.lower)
}

/**
 * Detect shell chaining, redirection, newline, or subshell substitution.
 * Backticks and `$(` are rejected everywhere; `;`, `|`, `&&`, `||`, `>`, `<`
 * are checked outside single/double quotes so e.g. `rg "a|b" src` stays valid.
 */
export function hasUnsafeShellMeta(command) {
  if (typeof command !== 'string' || !command.trim()) return true
  if (/[\r\n]/.test(command)) return true
  if (command.includes('`') || command.includes('$(')) return true

  let quote = null
  for (let i = 0; i < command.length; i++) {
    const ch = command[i]
    const next = command[i + 1]
    if (quote) {
      if (ch === '\\' && quote === '"' && i + 1 < command.length) {
        i++
        continue
      }
      if (ch === quote) quote = null
      continue
    }
    if (ch === '\'' || ch === '"') {
      quote = ch
      continue
    }
    if (ch === ';' || ch === '|' || ch === '>' || ch === '<') return true
    if (ch === '&' && (next === '&' || next === undefined || next === ' ')) return true
    if (ch === '&') return true
  }
  return quote !== null
}

function tokenizeSimpleCommand(command) {
  const tokens = []
  let current = ''
  let quote = null
  for (let i = 0; i < command.length; i++) {
    const ch = command[i]
    if (quote) {
      if (ch === '\\' && quote === '"' && i + 1 < command.length) {
        current += command[++i]
      } else if (ch === quote) {
        quote = null
      } else {
        current += ch
      }
      continue
    }
    if (ch === '\'' || ch === '"') {
      quote = ch
      continue
    }
    if (/\s/.test(ch)) {
      if (current) {
        tokens.push(current)
        current = ''
      }
      continue
    }
    current += ch
  }
  if (current) tokens.push(current)
  return tokens
}

const READ_ONLY_SINGLE_CMDS = new Set([
  'ls',
  'dir',
  'pwd',
  'cat',
  'head',
  'tail',
  'wc',
  'which',
  'where',
  'rg',
  'grep',
  'findstr',
  'stat',
  'file',
  'uname',
  'whoami',
  'id',
  'env',
  'get-childitem',
  'get-content',
  'get-location',
  'select-string',
  'gci',
  'gc',
  'gl',
])

const GIT_READ_ONLY_SUBCOMMANDS = new Set([
  'status',
  'diff',
  'log',
  'show',
  'rev-parse',
  'ls-files',
  'describe',
  'shortlog',
  'blame',
])

const GIT_BRANCH_FORBIDDEN_FLAGS = new Set([
  '-d',
  '-D',
  '-m',
  '-M',
  '-c',
  '-C',
  '-f',
  '--delete',
  '--move',
  '--copy',
  '--force',
  '--set-upstream-to',
  '-u',
  '--unset-upstream',
  '--edit-description',
])

/**
 * Built-in conservative read-only whitelist for bash/pwsh commands.
 */
export function isSafeReadOnlyCommand(command) {
  if (hasUnsafeShellMeta(command)) return false
  const tokens = tokenizeSimpleCommand(command.trim())
  if (tokens.length === 0) return false
  const cmd = tokens[0].toLowerCase()
  const rest = tokens.slice(1)

  if (READ_ONLY_SINGLE_CMDS.has(cmd)) {
    return true
  }

  if (cmd === 'git') {
    let subIdx = 0
    while (subIdx < rest.length && rest[subIdx].startsWith('-')) {
      if (rest[subIdx] === '-C' || rest[subIdx] === '-c' || rest[subIdx] === '--git-dir' || rest[subIdx] === '--work-tree') {
        subIdx += 2
      } else {
        subIdx += 1
      }
    }
    const sub = (rest[subIdx] || '').toLowerCase()
    if (!sub) return false
    if (GIT_READ_ONLY_SUBCOMMANDS.has(sub)) return true
    if (sub === 'branch') {
      const branchArgs = rest.slice(subIdx + 1)
      if (branchArgs.some((a) => GIT_BRANCH_FORBIDDEN_FLAGS.has(a))) return false
      if (branchArgs.length === 0) return true
      return branchArgs.every((a) => a.startsWith('-'))
    }
    return false
  }

  if (cmd === 'node') {
    return rest.length === 1 && (rest[0] === '-v' || rest[0] === '--version')
      || (rest.length >= 2 && (rest[0] === '--check' || rest[0] === '-c'))
  }

  if (cmd === 'npm' || cmd === 'pnpm' || cmd === 'python' || cmd === 'python3' || cmd === 'py') {
    return rest.length === 1 && (rest[0] === '-v' || rest[0] === '--version' || rest[0] === '-V')
  }

  if (cmd === 'pytest') {
    return rest.includes('--collect-only')
  }

  if (cmd === 'cargo') {
    return (rest[0] || '').toLowerCase() === 'check'
  }

  if (cmd === 'tsc' || (cmd === 'npx' && (rest[0] || '').toLowerCase() === 'tsc')) {
    return rest.includes('--noEmit')
  }

  return false
}

function normalizePathSlashes(value) {
  return String(value || '').trim().replace(/\\/g, '/')
}

function extractPathTokensFromShell(command) {
  const rawTokens = tokenizeSimpleCommand(command)
  const candidates = []
  for (const token of rawTokens) {
    if (!token) continue
    candidates.push(token)
    if (token.includes('=')) {
      const idx = token.indexOf('=')
      const rhs = token.slice(idx + 1)
      if (rhs) candidates.push(rhs)
    }
  }
  return candidates
}

/**
 * Check a path or shell command against built-in and user sensitive path rules.
 */
export function matchSensitivePath(targetPath, customProtectedText = '') {
  const normalized = normalizePathSlashes(targetPath).toLowerCase()
  if (!normalized) return null
  const clean = normalized.replace(/\/+$/, '')
  const base = clean.includes('/') ? clean.slice(clean.lastIndexOf('/') + 1) : clean

  if (!SAFE_ENV_ALLOW_BASENAMES.has(base)) {
    for (const rule of BUILTIN_SENSITIVE_RULES) {
      if (rule.test(clean, base)) {
        return { id: rule.id, label: rule.label, target: targetPath }
      }
    }
  }

  const customRules = parseRuleLines(customProtectedText)
  for (const rule of customRules) {
    if (SAFE_ENV_ALLOW_BASENAMES.has(base) && rule.kind === 'literal' && rule.lower === '.env') {
      continue
    }
    if (base.endsWith('.pub') && rule.kind === 'literal' && ['id_rsa', 'id_ed25519', 'id_dsa', 'id_ecdsa'].includes(rule.lower)) {
      continue
    }
    if (matchRuleEntry(rule, clean, { prefixOnly: false }) || matchRuleEntry(rule, base, { prefixOnly: false })) {
      return { id: 'custom-path', label: `protected path rule "${rule.raw}"`, target: targetPath }
    }
  }
  return null
}

/**
 * Extract affected file paths from standard DSH file/edit tool arguments.
 */
export function extractTargetPaths(toolName, args) {
  if (!args || typeof args !== 'object') return []
  const paths = []
  if (typeof args.file_path === 'string' && args.file_path.trim()) {
    paths.push(args.file_path.trim())
  }
  if (typeof args.path === 'string' && args.path.trim()) {
    paths.push(args.path.trim())
  }
  if (toolName === 'apply_patch' && typeof args.input === 'string') {
    for (const line of args.input.split(/\r?\n/)) {
      const m = /^\*\*\*\s+(?:Update File|Add File|Delete File|Move to):\s*(.+)$/.exec(line.trim())
      if (m && m[1]?.trim()) paths.push(m[1].trim())
    }
  }
  return [...new Set(paths)]
}

/**
 * Evaluate a single DSH tool call against dsh-command-guard rules.
 * Priority is strictly fail-closed:
 *   1. Disabled -> passthrough
 *   2. Sensitive path guard -> deny
 *   3. Custom deny rules & built-in dangerous command rules -> deny
 *   4. Custom allow rules & built-in read-only whitelist -> allow (shell only)
 *   5. Otherwise -> passthrough
 */
export function evaluateToolCall(toolName, args, rawConfig = DEFAULT_CONFIG) {
  const cfg = { ...DEFAULT_CONFIG, ...(rawConfig || {}) }
  if (!cfg.enabled) {
    return { decision: 'passthrough', category: 'disabled', rule: null, reason: 'Command Guard disabled' }
  }

  const isShell = SHELL_TOOL_NAMES.includes(toolName)
  const isFileTool = FILE_TOOL_NAMES.includes(toolName)
  const command = isShell && typeof args?.command === 'string' ? args.command.trim() : ''

  // Priority 2: Sensitive Path Guard (applies to both file tools and shell tokens)
  if (cfg.protectSensitivePaths) {
    if (isFileTool) {
      for (const p of extractTargetPaths(toolName, args)) {
        const hit = matchSensitivePath(p, cfg.protectedPathsText)
        if (hit) {
          return {
            decision: 'deny',
            category: 'sensitive-path',
            rule: hit.id,
            reason: `Command Guard blocked access to sensitive path "${hit.target}" (${hit.label}).`,
          }
        }
      }
    }
    if (isShell && command) {
      for (const token of extractPathTokensFromShell(command)) {
        const hit = matchSensitivePath(token, cfg.protectedPathsText)
        if (hit) {
          return {
            decision: 'deny',
            category: 'sensitive-path',
            rule: hit.id,
            reason: `Command Guard blocked shell access involving sensitive path "${hit.target}" (${hit.label}).`,
          }
        }
      }
    }
  }

  // Priority 3: Custom deny rules & built-in dangerous command rules (shell tools)
  if (isShell && command) {
    for (const rule of parseRuleLines(cfg.denyRulesText)) {
      if (matchRuleEntry(rule, command, { prefixOnly: false })) {
        return {
          decision: 'deny',
          category: 'custom-deny',
          rule: rule.raw,
          reason: `Command Guard denied command matching custom rule "${rule.raw}".`,
        }
      }
    }
    if (cfg.blockDangerousCommands) {
      for (const pattern of BUILTIN_DANGEROUS_PATTERNS) {
        if (pattern.regex.test(command)) {
          return {
            decision: 'deny',
            category: 'dangerous-command',
            rule: pattern.id,
            reason: `Command Guard blocked high-risk command (${pattern.label}).`,
          }
        }
      }
    }
  }

  // Priority 4: Allow rules & read-only whitelist (shell tools only)
  if (isShell && command) {
    for (const rule of parseRuleLines(cfg.allowRulesText)) {
      if (rule.kind === 'regex') {
        if (matchRuleEntry(rule, command)) {
          return {
            decision: 'allow',
            category: 'custom-allow',
            rule: rule.raw,
            reason: `Auto-allowed by custom regex rule ${rule.raw}.`,
          }
        }
      } else if (!hasUnsafeShellMeta(command) && matchRuleEntry(rule, command, { prefixOnly: true })) {
        return {
          decision: 'allow',
          category: 'custom-allow',
          rule: rule.raw,
          reason: `Auto-allowed by custom prefix rule "${rule.raw}".`,
        }
      }
    }

    if (cfg.autoApproveReadOnly && isSafeReadOnlyCommand(command)) {
      return {
        decision: 'allow',
        category: 'readonly-whitelist',
        rule: 'builtin-readonly',
        reason: 'Auto-allowed safe read-only command.',
      }
    }
  }

  return {
    decision: 'passthrough',
    category: 'default',
    rule: null,
    reason: 'No guard rule matched; deferring to default DSH approval policy.',
  }
}
