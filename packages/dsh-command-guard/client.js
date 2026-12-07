/**
 * Browser UI for dsh-command-guard:
 * - `settings.section.icon`: crisp monochrome shield + terminal caret icon
 * - `settings.section`: Command Guard rules, live rule tester, and post-edit verification hook
 */
window.__ModuleLoader__.load({
  id: 'dsh-command-guard',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useEffect, useMemo, useState } = React
    const nativeSyncExternalStore = React.useSyncExternalStore

    function useSyncExternalStore(subscribe, getSnapshot) {
      if (nativeSyncExternalStore) return nativeSyncExternalStore(subscribe, getSnapshot)
      const [value, setValue] = useState(getSnapshot)
      useEffect(() => {
        const unsubscribe = subscribe(() => setValue(getSnapshot()))
        setValue(getSnapshot())
        return unsubscribe
      }, [])
      return value
    }

    const SETTINGS_NS = 'command-guard'

    const DEFAULT_ALLOW_RULES = [
      '# Read-only checks & tests (prefix or /regex/)',
      'npm test',
      'pnpm test',
      'vitest run',
      'jest --passWithNoTests',
      'pytest',
      'cargo check',
      'go test',
    ].join('\n')

    const DEFAULT_DENY_RULES = [
      '# Custom deny patterns (substring or /regex/flags)',
      'git push --force',
      'git reset --hard',
    ].join('\n')

    const DEFAULT_PROTECTED_PATHS = [
      '# Extra sensitive filenames or regex patterns',
      '.env',
      '.credentials.yaml',
      '.credentials.yml',
      'id_rsa',
      'id_ed25519',
    ].join('\n')

    const DEFAULTS = {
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
    }

    const COPY = {
      zh: {
        tabLabel: '命令安全守卫',
        title: 'Command Guard 命令安全守卫',
        subtitle: '按规则自动放行只读巡检命令、硬拦截高危指令与敏感凭据路径，并在修改代码后自动触发语法校验。',
        refresh: '刷新',
        refreshing: '刷新中…',
        loading: '正在读取安全策略配置…',
        loadError: '读取配置失败',
        retry: '重试',
        readonly: '当前 profile 配置不可写（只读模式）。',
        statusOn: '守卫运行中',
        statusOff: '已暂停',
        masterLabel: '启用命令与路径安全守卫',
        masterHint: '关闭后所有规则与改后自动校验都会直通，交回 DSH 原生审批策略。',
        testerTitle: '实时规则演练（Dry-Run）',
        testerPlaceholder: '输入一条命令或文件路径测试判定结果，如 git status、cat .env、rm -rf /',
        testerPreset1: 'git status',
        testerPreset2: 'cat .env',
        testerPreset3: 'git push --force origin main',
        testerPreset4: 'npm test',
        verdictAllow: '自动放行',
        verdictDeny: '直接拦截',
        verdictAsk: '默认审批',
        switchesTitle: '核心策略开关',
        autoReadOnlyLabel: '安全只读命令白名单自动放行',
        autoReadOnlyDesc: '自动放行无管道/重定向的 git status、ls、rg、cat、node --check 等只读指令（仍受敏感路径保护约束）。',
        blockDangerLabel: '高危破坏性指令硬拦截',
        blockDangerDesc: '阻止 rm -rf /、git reset --hard、git push --force、DROP TABLE、curl | sh 等高风险操作。',
        protectPathLabel: '敏感密钥与凭据路径保护',
        protectPathDesc: '拦截读取或写入 .env、.credentials.yaml、.ssh 私钥、.pem/.key 等敏感文件（.env.example 例外）。',
        rulesTitle: '自定义规则列表',
        restoreDefaults: '恢复默认规则',
        allowRulesLabel: '自定义放行前缀 / 正则（每行一条）',
        denyRulesLabel: '自定义拒绝规则（每行一条）',
        protectedPathsLabel: '额外敏感路径规则（每行一条）',
        rulesHint: '支持 # 注释、前缀/子串匹配，或使用 /pattern/i 正则语法；拒绝规则优先级始终高于放行规则。',
        verifyTitle: '改后自动校验（Post-Edit Hook）',
        verifyToggleLabel: '编辑文件后自动运行语法检查',
        verifyToggleDesc: '在 write / edit / apply_patch / str_replace_editor 完成后自动检测修改到的文件并把错误反馈给模型。',
        verifyBuiltinLabel: '内置零配置检查器：',
        verifyModeLabel: '发现语法或校验错误时的处理方式',
        verifyModeAppend: '追加错误提醒（推荐）',
        verifyModeBlock: '阻断工具结果并要求修复',
        customVerifyLabel: '可选扩展校验命令（工作区有文件变更时执行）',
        customVerifyPlaceholder: '例如：npx tsc --noEmit 或 pnpm lint（留空则仅跑内置检查）',
        reset: '撤销改动',
        save: '保存配置',
        saving: '保存中…',
        saved: '已保存并即时生效',
        saveFailed: '保存失败',
        tip: '会话内可用 /guard 查看拦截统计，或运行 /guard test <命令> 快速演练当前规则。',
      },
      en: {
        tabLabel: 'Command Guard',
        title: 'Command Guard & Post-Edit Hook',
        subtitle: 'Auto-allow safe read-only commands, hard-deny destructive actions and secret files, and automatically verify edited code.',
        refresh: 'Refresh',
        refreshing: 'Refreshing…',
        loading: 'Loading guard policy…',
        loadError: 'Failed to load',
        retry: 'Retry',
        readonly: 'This profile is currently read-only.',
        statusOn: 'Active',
        statusOff: 'Paused',
        masterLabel: 'Enable Command Guard & Hooks',
        masterHint: 'When off, all tool calls and edits pass straight through to default DSH approval.',
        testerTitle: 'Live Rule Tester (Dry-Run)',
        testerPlaceholder: 'Type a command or file path to preview verdict, e.g. git status, cat .env, rm -rf /',
        testerPreset1: 'git status',
        testerPreset2: 'cat .env',
        testerPreset3: 'git push --force origin main',
        testerPreset4: 'npm test',
        verdictAllow: 'AUTO-ALLOW',
        verdictDeny: 'HARD DENY',
        verdictAsk: 'ASK / DEFAULT',
        switchesTitle: 'Core Security Switches',
        autoReadOnlyLabel: 'Auto-allow safe read-only shell commands',
        autoReadOnlyDesc: 'Allows pipe-free read-only commands such as git status, ls, rg, cat, and node --check (still subject to sensitive path checks).',
        blockDangerLabel: 'Block destructive high-risk commands',
        blockDangerDesc: 'Hard-denies rm -rf /, git reset --hard, git push --force, DROP TABLE, curl | sh, and similar hazards.',
        protectPathLabel: 'Protect secrets & credential files',
        protectPathDesc: 'Blocks reads or edits targeting .env, .credentials.yaml, .ssh private keys, and *.pem/*.key (.env.example stays allowed).',
        rulesTitle: 'Custom Rule Lists',
        restoreDefaults: 'Restore Defaults',
        allowRulesLabel: 'Custom allow prefixes / regexes (one per line)',
        denyRulesLabel: 'Custom deny patterns (one per line)',
        protectedPathsLabel: 'Extra sensitive paths (one per line)',
        rulesHint: 'Supports # comments, literal prefix/substring rules, and /pattern/i regexes. Deny rules always override allow rules.',
        verifyTitle: 'Post-Edit Auto-Verification Hook',
        verifyToggleLabel: 'Run automatic syntax checks after file edits',
        verifyToggleDesc: 'Automatically validates edited files after write / edit / apply_patch / str_replace_editor and reports errors back to the model.',
        verifyBuiltinLabel: 'Built-in fast checkers:',
        verifyModeLabel: 'On verification failure',
        verifyModeAppend: 'Append Warning (Recommended)',
        verifyModeBlock: 'Block Tool Result',
        customVerifyLabel: 'Optional project check command (runs after file edits)',
        customVerifyPlaceholder: 'e.g. npx tsc --noEmit or pnpm lint (leave blank for built-in checks only)',
        reset: 'Reset',
        save: 'Save Settings',
        saving: 'Saving…',
        saved: 'Saved & applied live',
        saveFailed: 'Save failed',
        tip: 'Run /guard in chat to view session stats or /guard test <command> to test any command.',
      },
    }

    function activeLocale(ctx) {
      const snapshot = ctx?.locale?.getLocale?.()
      return typeof snapshot?.active === 'string' ? snapshot.active : ''
    }

    function getCopy(ctx) {
      return activeLocale(ctx).toLowerCase().startsWith('zh') ? COPY.zh : COPY.en
    }

    function normalizeConfig(value) {
      const raw = value && typeof value === 'object' ? value : {}
      return {
        enabled: raw.enabled !== undefined ? Boolean(raw.enabled) : DEFAULTS.enabled,
        autoApproveReadOnly: raw.autoApproveReadOnly !== undefined ? Boolean(raw.autoApproveReadOnly) : DEFAULTS.autoApproveReadOnly,
        blockDangerousCommands: raw.blockDangerousCommands !== undefined ? Boolean(raw.blockDangerousCommands) : DEFAULTS.blockDangerousCommands,
        protectSensitivePaths: raw.protectSensitivePaths !== undefined ? Boolean(raw.protectSensitivePaths) : DEFAULTS.protectSensitivePaths,
        allowRulesText: typeof raw.allowRulesText === 'string' ? raw.allowRulesText : DEFAULTS.allowRulesText,
        denyRulesText: typeof raw.denyRulesText === 'string' ? raw.denyRulesText : DEFAULTS.denyRulesText,
        protectedPathsText: typeof raw.protectedPathsText === 'string' ? raw.protectedPathsText : DEFAULTS.protectedPathsText,
        postEditVerify: raw.postEditVerify !== undefined ? Boolean(raw.postEditVerify) : DEFAULTS.postEditVerify,
        postEditMode: raw.postEditMode === 'block' ? 'block' : 'append',
        customVerifyCommand: typeof raw.customVerifyCommand === 'string' ? raw.customVerifyCommand : '',
      }
    }

    function configsEqual(a, b) {
      return (
        a.enabled === b.enabled
        && a.autoApproveReadOnly === b.autoApproveReadOnly
        && a.blockDangerousCommands === b.blockDangerousCommands
        && a.protectSensitivePaths === b.protectSensitivePaths
        && a.allowRulesText === b.allowRulesText
        && a.denyRulesText === b.denyRulesText
        && a.protectedPathsText === b.protectedPathsText
        && a.postEditVerify === b.postEditVerify
        && a.postEditMode === b.postEditMode
        && a.customVerifyCommand === b.customVerifyCommand
      )
    }

    /* Client dry-run evaluator mirroring lib/rules.js */
    const SAFE_ENV_ALLOW = new Set(['.env.example', '.env.sample', '.env.template', '.env.schema', '.env.dist'])
    const DANGEROUS_PATTERNS = [
      { label: 'Recursive force delete on root/home', re: /\brm\s+(?:-[a-zA-Z]*r[a-zA-Z]*f[a-zA-Z]*|-[a-zA-Z]*f[a-zA-Z]*r[a-zA-Z]*)\s+(?:\/(?:\s|$|\*)|~(?:\/|\s|$)|\*|[a-zA-Z]:\\(?:\s|$|\*))/i },
      { label: 'git push --force / -f', re: /\bgit\s+push\b(?:[^\n;]*\s)(?:--force(?!-with-lease)|-f)(?:\s|$)/i },
      { label: 'git reset --hard', re: /\bgit\s+reset\b(?:[^\n;]*\s)--hard(?:\s|$)/i },
      { label: 'git clean -f', re: /\bgit\s+clean\b(?:[^\n;]*\s)-[a-zA-Z]*f/i },
      { label: 'Destructive disk/SQL command', re: /\b(?:mkfs(?:\.[a-z0-9]+)?|dd\s+if=|DROP\s+(?:DATABASE|TABLE)|TRUNCATE\s+TABLE)\b/i },
      { label: 'Remote pipe to shell', re: /\b(?:curl|wget)\b[^\n|]*\|\s*(?:sh|bash|zsh|pwsh)\b/i },
    ]
    const READ_ONLY_SINGLE = new Set([
      'ls', 'dir', 'pwd', 'cat', 'head', 'tail', 'wc', 'which', 'where',
      'rg', 'grep', 'findstr', 'stat', 'get-childitem', 'get-content', 'get-location', 'gci', 'gc', 'gl',
    ])
    const GIT_RO = new Set(['status', 'diff', 'log', 'show', 'rev-parse', 'ls-files', 'describe', 'shortlog', 'blame'])

    function parseClientRules(text) {
      const rules = []
      for (const raw of String(text || '').split(/\r?\n/)) {
        const line = raw.trim()
        if (!line || line.startsWith('#')) continue
        if (line.startsWith('/') && line.lastIndexOf('/') > 0) {
          const last = line.lastIndexOf('/')
          try {
            rules.push({ kind: 'regex', raw: line, regex: new RegExp(line.slice(1, last), line.slice(last + 1).replace(/g/g, '') || 'i') })
            continue
          } catch { /* fallback */ }
        }
        rules.push({ kind: 'literal', raw: line, lower: line.toLowerCase() })
      }
      return rules
    }

    function hasMeta(cmd) {
      if (!cmd || /[\r\n`]|\$\(/.test(cmd)) return true
      let q = null
      for (let i = 0; i < cmd.length; i++) {
        const c = cmd[i]
        if (q) {
          if (c === '\\' && q === '"' && i + 1 < cmd.length) { i++; continue }
          if (c === q) q = null
          continue
        }
        if (c === '\'' || c === '"') { q = c; continue }
        if (c === ';' || c === '|' || c === '>' || c === '<' || c === '&') return true
      }
      return q !== null
    }

    function matchesSensitiveToken(token, customText) {
      const norm = String(token || '').trim().replace(/\\/g, '/').toLowerCase().replace(/\/+$/, '')
      if (!norm) return null
      const base = norm.includes('/') ? norm.slice(norm.lastIndexOf('/') + 1) : norm
      if (!SAFE_ENV_ALLOW.has(base)) {
        if (base === '.env' || base.startsWith('.env.')) return '.env secrets'
        if (base === '.credentials.yaml' || base === '.credentials.yml') return '.credentials.yaml'
        if (!base.endsWith('.pub') && (['id_rsa', 'id_ed25519', 'id_dsa'].includes(base) || /(?:^|\/)\.ssh(?:\/|$)/.test(norm))) return 'SSH private key'
        if (/\.(pem|key|p12|pfx)$/.test(base) || ['.npmrc', '.pypirc', '.netrc', 'secrets.json', 'secrets.yaml'].includes(base)) return 'Private key / secrets'
      }
      for (const r of parseClientRules(customText)) {
        if (SAFE_ENV_ALLOW.has(base) && r.kind === 'literal' && r.lower === '.env') continue
        if (base.endsWith('.pub') && r.kind === 'literal' && ['id_rsa', 'id_ed25519', 'id_dsa', 'id_ecdsa'].includes(r.lower)) continue
        if (r.kind === 'regex' ? (r.regex.test(norm) || r.regex.test(base)) : (norm.includes(r.lower) || base.includes(r.lower))) {
          return `rule "${r.raw}"`
        }
      }
      return null
    }

    function dryRunPreview(sample, cfg) {
      const input = String(sample || '').trim()
      if (!input) return { decision: 'passthrough', reason: 'Enter a command or file path to evaluate.' }
      if (!cfg.enabled) return { decision: 'passthrough', reason: 'Guard disabled — defers to default approval.' }
      if (cfg.protectSensitivePaths) {
        for (const tok of input.split(/\s+/)) {
          const hit = matchesSensitiveToken(tok, cfg.protectedPathsText)
          if (hit) return { decision: 'deny', reason: `Blocked sensitive path (${hit})` }
        }
      }
      for (const r of parseClientRules(cfg.denyRulesText)) {
        const hit = r.kind === 'regex' ? r.regex.test(input) : input.toLowerCase().includes(r.lower)
        if (hit) return { decision: 'deny', reason: `Matched custom deny rule "${r.raw}"` }
      }
      if (cfg.blockDangerousCommands) {
        for (const p of DANGEROUS_PATTERNS) {
          if (p.re.test(input)) return { decision: 'deny', reason: `Blocked built-in danger pattern (${p.label})` }
        }
      }
      for (const r of parseClientRules(cfg.allowRulesText)) {
        if (r.kind === 'regex') {
          if (r.regex.test(input)) return { decision: 'allow', reason: `Matched custom allow regex ${r.raw}` }
        } else if (!hasMeta(input) && (input.toLowerCase() === r.lower || input.toLowerCase().startsWith(r.lower + ' '))) {
          return { decision: 'allow', reason: `Matched custom allow prefix "${r.raw}"` }
        }
      }
      if (cfg.autoApproveReadOnly && !hasMeta(input)) {
        const parts = input.split(/\s+/)
        const cmd = (parts[0] || '').toLowerCase()
        if (READ_ONLY_SINGLE.has(cmd)) return { decision: 'allow', reason: `Built-in read-only command (${cmd})` }
        if (cmd === 'git' && GIT_RO.has((parts[1] || '').toLowerCase())) return { decision: 'allow', reason: `Built-in read-only git ${parts[1]}` }
        if (cmd === 'node' && (parts[1] === '-v' || parts[1] === '--version' || parts[1] === '--check')) return { decision: 'allow', reason: 'Built-in safe node check' }
      }
      return { decision: 'passthrough', reason: 'No guard rule matched — defers to DSH approval prompt.' }
    }

    function unwrap(res) {
      if (res && res.ok === true) return res.value
      const msg = res?.error ? `${res.error.code || 'ERROR'}: ${res.error.message || 'Unknown error'}` : 'Remote call failed'
      throw new Error(msg)
    }

    let storeState = {
      loaded: false,
      loading: false,
      error: null,
      writable: true,
      revision: undefined,
      config: { ...DEFAULTS },
    }
    const listeners = new Set()
    let inflightLoad = null

    function setStore(patch) {
      storeState = { ...storeState, ...patch }
      for (const l of [...listeners]) l()
    }

    function subscribeStore(l) {
      listeners.add(l)
      return () => listeners.delete(l)
    }

    function getStoreSnapshot() {
      return storeState
    }

    function loadSettings(ctx) {
      if (!ctx?.remote?.settings) return Promise.resolve()
      if (inflightLoad) return inflightLoad
      setStore({ loading: true, error: null })
      inflightLoad = ctx.remote.settings
        .describe()
        .then(unwrap)
        .then((settingsRes) => {
          const nsEntry = (settingsRes?.namespaces || []).find((n) => n?.ns === SETTINGS_NS)
          setStore({
            loaded: true,
            loading: false,
            error: null,
            writable: settingsRes?.writable !== false,
            revision: nsEntry?.revision,
            config: normalizeConfig(nsEntry?.value),
          })
        })
        .catch((err) => {
          setStore({ loading: false, error: String(err?.message || err) })
        })
        .finally(() => {
          inflightLoad = null
        })
      return inflightLoad
    }

    const CSS = `
.dcg-root{max-width:740px;padding:4px 0 32px;color:var(--dsw-alias-label-primary);font:inherit}
.dcg-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;margin-bottom:16px}
.dcg-head__copy{min-width:0;flex:1}
.dcg-title{margin:0;font-size:18px;font-weight:650;letter-spacing:-.015em;line-height:1.3}
.dcg-subtitle{margin:5px 0 0;font-size:12.5px;line-height:1.55;color:var(--dsw-alias-label-secondary)}
.dcg-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:32px;padding:0 12px;border-radius:8px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;font-weight:500;line-height:1;white-space:nowrap;flex-shrink:0;cursor:pointer;transition:background-color .14s ease,border-color .14s ease,opacity .14s ease}
.dcg-btn:hover:not(:disabled){background:var(--dsw-alias-bg-skeleton)}
.dcg-btn:disabled{opacity:.48;cursor:not-allowed}
.dcg-btn--primary{border-color:var(--dsw-alias-brand-primary,#4d6bfe);background:var(--dsw-alias-brand-primary,#4d6bfe);color:#fff;padding:0 16px}
.dcg-btn--ghost{border-color:transparent;background:transparent;color:var(--dsw-alias-label-secondary)}
.dcg-btn--sm{height:26px;padding:0 9px;font-size:11.5px;border-radius:6px}
.dcg-card{border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-base);padding:15px 16px;margin-bottom:12px}
.dcg-card__head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}
.dcg-card__title{margin:0;font-size:13.5px;font-weight:600;color:var(--dsw-alias-label-primary)}
.dcg-switch-row{display:flex;align-items:flex-start;justify-content:space-between;gap:14px;padding:8px 0}
.dcg-switch-row+.dcg-switch-row{border-top:1px solid var(--dsw-alias-border-l1)}
.dcg-switch-row__copy{min-width:0;flex:1}
.dcg-switch-row__title{font-size:13px;font-weight:550;line-height:1.35}
.dcg-switch-row__desc{margin-top:3px;font-size:11.5px;line-height:1.45;color:var(--dsw-alias-label-secondary)}
.dcg-toggle{position:relative;width:38px;height:22px;border-radius:999px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-skeleton);padding:0;cursor:pointer;flex:none;transition:background-color .16s ease,border-color .16s ease}
.dcg-toggle[data-checked="true"]{background:var(--dsw-alias-brand-primary,#4d6bfe);border-color:var(--dsw-alias-brand-primary,#4d6bfe)}
.dcg-toggle__thumb{position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.18);transition:transform .16s ease}
.dcg-toggle[data-checked="true"] .dcg-toggle__thumb{transform:translateX(16px)}
.dcg-toggle:disabled{opacity:.5;cursor:not-allowed}
.dcg-input{width:100%;height:34px;box-sizing:border-box;padding:0 11px;border-radius:8px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;outline:none}
.dcg-input:focus,.dcg-textarea:focus{border-color:var(--dsw-alias-brand-primary,#4d6bfe);box-shadow:0 0 0 2px rgba(77,107,254,.15)}
.dcg-textarea{width:100%;min-height:86px;box-sizing:border-box;padding:8px 10px;border-radius:8px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-skeleton);color:var(--dsw-alias-label-primary);font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:11.5px;line-height:1.5;resize:vertical;outline:none}
.dcg-grid2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
@media (max-width:580px){.dcg-grid2{grid-template-columns:1fr}}
.dcg-label{display:block;font-size:12px;font-weight:550;margin-bottom:6px;color:var(--dsw-alias-label-primary)}
.dcg-hint{font-size:11.5px;color:var(--dsw-alias-label-secondary);line-height:1.45;margin-top:6px}
.dcg-tester-bar{display:flex;align-items:center;gap:8px;margin-bottom:8px}
.dcg-tester-presets{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:10px}
.dcg-verdict{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 11px;border-radius:8px;background:var(--dsw-alias-bg-skeleton);border:1px solid var(--dsw-alias-border-l1);font-size:12px}
.dcg-pill{display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:650;white-space:nowrap;flex:none}
.dcg-pill--allow{background:rgba(34,197,94,.14);color:#16a34a}
.dcg-pill--deny{background:rgba(239,68,68,.14);color:#dc2626}
.dcg-pill--passthrough{background:rgba(148,163,184,.16);color:var(--dsw-alias-label-secondary)}
.dcg-badges{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:8px}
.dcg-badge{padding:2px 8px;border-radius:6px;font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:11px;background:var(--dsw-alias-bg-skeleton);border:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-secondary)}
.dcg-seg{display:inline-flex;padding:3px;border-radius:9px;background:var(--dsw-alias-bg-skeleton);border:1px solid var(--dsw-alias-border-l1)}
.dcg-seg__btn{height:28px;padding:0 12px;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;font-weight:500;cursor:pointer;white-space:nowrap}
.dcg-seg__btn[data-active="true"]{background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);box-shadow:0 1px 2px rgba(15,23,42,.08)}
.dcg-banner{padding:10px 12px;border-radius:9px;font-size:12px;background:var(--dsw-alias-bg-skeleton);color:var(--dsw-alias-label-secondary);margin-bottom:12px;display:flex;align-items:center;justify-content:space-between;gap:10px}
.dcg-banner--err{background:rgba(239,68,68,.1);color:#dc2626}
.dcg-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:14px}
.dcg-foot__status{font-size:12px;font-weight:500;min-height:20px}
.dcg-foot__status--ok{color:#16a34a}
.dcg-foot__status--err{color:#dc2626}
.dcg-foot__actions{display:flex;align-items:center;gap:8px;margin-left:auto}
.dcg-tip{margin-top:10px;font-size:11.5px;color:var(--dsw-alias-label-secondary);opacity:.86}
`

    function installStyles() {
      const existing = document.getElementById('dsh-command-guard-style')
      if (existing) return () => {}
      const style = document.createElement('style')
      style.id = 'dsh-command-guard-style'
      style.textContent = CSS
      document.head.appendChild(style)
      return () => style.remove()
    }

    /**
     * Distinctive monochrome outline icon: shield framing a `>_` command prompt.
     */
    function CommandGuardNavIcon(props) {
      const size = props?.size || 16
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 18 18',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.55,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
          focusable: false,
        },
        h('path', { d: 'M9 2.2 14.5 4.4v4.3c0 3.35-2.32 5.95-5.5 7.1-3.18-1.15-5.5-3.75-5.5-7.1V4.4L9 2.2Z' }),
        h('path', { d: 'M6.4 7.3 8.1 9 6.4 10.7' }),
        h('path', { d: 'M9.3 10.7h2.3' }),
      )
    }

    function Toggle({ checked, disabled, onChange }) {
      return h(
        'button',
        {
          type: 'button',
          role: 'switch',
          'aria-checked': checked ? 'true' : 'false',
          'data-checked': checked ? 'true' : 'false',
          disabled,
          className: 'dcg-toggle',
          onClick: () => onChange(!checked),
        },
        h('span', { className: 'dcg-toggle__thumb' }),
      )
    }

    function makeSettingsTab(ctx) {
      return function CommandGuardSettingsTab() {
        const snap = useSyncExternalStore(subscribeStore, getStoreSnapshot)
        const [draft, setDraft] = useState(snap.config)
        const [saving, setSaving] = useState(false)
        const [feedback, setFeedback] = useState(null)
        const [testInput, setTestInput] = useState('git status')

        const t = getCopy(ctx)

        useEffect(() => {
          if (!snap.loaded && !snap.loading) loadSettings(ctx)
        }, [])

        useEffect(() => {
          setDraft(snap.config)
        }, [snap.config])

        const isDirty = useMemo(() => !configsEqual(draft, snap.config), [draft, snap.config])
        const verdict = useMemo(() => dryRunPreview(testInput, draft), [testInput, draft])

        const onSave = async () => {
          if (!snap.writable || saving || !isDirty) return
          setSaving(true)
          setFeedback(null)
          try {
            unwrap(await ctx.remote.settings.update(SETTINGS_NS, draft, snap.revision))
            await loadSettings(ctx)
            setFeedback({ kind: 'ok', text: t.saved })
          } catch (err) {
            setFeedback({ kind: 'err', text: `${t.saveFailed}: ${String(err?.message || err)}` })
          } finally {
            setSaving(false)
          }
        }

        const updateField = (key, value) => {
          setFeedback(null)
          setDraft((prev) => ({ ...prev, [key]: value }))
        }

        return h(
          'div',
          { className: 'dcg-root' },
          h(
            'div',
            { className: 'dcg-head' },
            h(
              'div',
              { className: 'dcg-head__copy' },
              h('h2', { className: 'dcg-title' }, t.title),
              h('p', { className: 'dcg-subtitle' }, t.subtitle),
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'dcg-btn',
                disabled: snap.loading,
                onClick: () => loadSettings(ctx),
              },
              snap.loading ? t.refreshing : t.refresh,
            ),
          ),

          !snap.writable ? h('div', { className: 'dcg-banner' }, t.readonly) : null,
          snap.error
            ? h(
                'div',
                { className: 'dcg-banner dcg-banner--err' },
                h('span', null, `${t.loadError}: ${snap.error}`),
                h('button', { type: 'button', className: 'dcg-btn dcg-btn--sm', onClick: () => loadSettings(ctx) }, t.retry),
              )
            : null,

          h(
            'div',
            { className: 'dcg-card' },
            h(
              'div',
              { className: 'dcg-switch-row', style: { paddingTop: 0, paddingBottom: 10 } },
              h(
                'div',
                { className: 'dcg-switch-row__copy' },
                h(
                  'div',
                  { className: 'dcg-switch-row__title', style: { display: 'flex', alignItems: 'center', gap: 8 } },
                  t.masterLabel,
                  h(
                    'span',
                    { className: `dcg-pill ${draft.enabled ? 'dcg-pill--allow' : 'dcg-pill--passthrough'}` },
                    draft.enabled ? t.statusOn : t.statusOff,
                  ),
                ),
                h('div', { className: 'dcg-switch-row__desc' }, t.masterHint),
              ),
              h(Toggle, {
                checked: draft.enabled,
                disabled: !snap.writable || saving,
                onChange: (val) => updateField('enabled', val),
              }),
            ),
          ),

          h(
            'div',
            { className: 'dcg-card' },
            h('div', { className: 'dcg-card__head' }, h('h3', { className: 'dcg-card__title' }, t.testerTitle)),
            h(
              'div',
              { className: 'dcg-tester-bar' },
              h('input', {
                type: 'text',
                className: 'dcg-input',
                value: testInput,
                placeholder: t.testerPlaceholder,
                onChange: (e) => setTestInput(e.target.value),
              }),
            ),
            h(
              'div',
              { className: 'dcg-tester-presets' },
              [t.testerPreset1, t.testerPreset2, t.testerPreset3, t.testerPreset4].map((preset) =>
                h(
                  'button',
                  {
                    key: preset,
                    type: 'button',
                    className: 'dcg-btn dcg-btn--sm',
                    onClick: () => setTestInput(preset),
                  },
                  preset,
                ),
              ),
            ),
            h(
              'div',
              { className: 'dcg-verdict' },
              h('span', { style: { color: 'var(--dsw-alias-label-secondary)', minWidth: 0 } }, verdict.reason),
              h(
                'span',
                {
                  className: `dcg-pill ${
                    verdict.decision === 'allow'
                      ? 'dcg-pill--allow'
                      : verdict.decision === 'deny'
                        ? 'dcg-pill--deny'
                        : 'dcg-pill--passthrough'
                  }`,
                },
                verdict.decision === 'allow' ? t.verdictAllow : verdict.decision === 'deny' ? t.verdictDeny : t.verdictAsk,
              ),
            ),
          ),

          h(
            'div',
            { className: 'dcg-card' },
            h('div', { className: 'dcg-card__head' }, h('h3', { className: 'dcg-card__title' }, t.switchesTitle)),
            h(
              'div',
              { className: 'dcg-switch-row' },
              h(
                'div',
                { className: 'dcg-switch-row__copy' },
                h('div', { className: 'dcg-switch-row__title' }, t.autoReadOnlyLabel),
                h('div', { className: 'dcg-switch-row__desc' }, t.autoReadOnlyDesc),
              ),
              h(Toggle, {
                checked: draft.autoApproveReadOnly,
                disabled: !snap.writable || saving || !draft.enabled,
                onChange: (val) => updateField('autoApproveReadOnly', val),
              }),
            ),
            h(
              'div',
              { className: 'dcg-switch-row' },
              h(
                'div',
                { className: 'dcg-switch-row__copy' },
                h('div', { className: 'dcg-switch-row__title' }, t.blockDangerLabel),
                h('div', { className: 'dcg-switch-row__desc' }, t.blockDangerDesc),
              ),
              h(Toggle, {
                checked: draft.blockDangerousCommands,
                disabled: !snap.writable || saving || !draft.enabled,
                onChange: (val) => updateField('blockDangerousCommands', val),
              }),
            ),
            h(
              'div',
              { className: 'dcg-switch-row', style: { paddingBottom: 0 } },
              h(
                'div',
                { className: 'dcg-switch-row__copy' },
                h('div', { className: 'dcg-switch-row__title' }, t.protectPathLabel),
                h('div', { className: 'dcg-switch-row__desc' }, t.protectPathDesc),
              ),
              h(Toggle, {
                checked: draft.protectSensitivePaths,
                disabled: !snap.writable || saving || !draft.enabled,
                onChange: (val) => updateField('protectSensitivePaths', val),
              }),
            ),
          ),

          h(
            'div',
            { className: 'dcg-card' },
            h(
              'div',
              { className: 'dcg-card__head' },
              h('h3', { className: 'dcg-card__title' }, t.rulesTitle),
              h(
                'button',
                {
                  type: 'button',
                  className: 'dcg-btn dcg-btn--sm',
                  disabled: !snap.writable || saving,
                  onClick: () => {
                    setFeedback(null)
                    setDraft((prev) => ({
                      ...prev,
                      allowRulesText: DEFAULT_ALLOW_RULES,
                      denyRulesText: DEFAULT_DENY_RULES,
                      protectedPathsText: DEFAULT_PROTECTED_PATHS,
                    }))
                  },
                },
                t.restoreDefaults,
              ),
            ),
            h(
              'div',
              { className: 'dcg-grid2', style: { marginBottom: 12 } },
              h(
                'div',
                null,
                h('label', { className: 'dcg-label' }, t.allowRulesLabel),
                h('textarea', {
                  className: 'dcg-textarea',
                  disabled: !snap.writable || saving,
                  value: draft.allowRulesText,
                  onChange: (e) => updateField('allowRulesText', e.target.value),
                }),
              ),
              h(
                'div',
                null,
                h('label', { className: 'dcg-label' }, t.denyRulesLabel),
                h('textarea', {
                  className: 'dcg-textarea',
                  disabled: !snap.writable || saving,
                  value: draft.denyRulesText,
                  onChange: (e) => updateField('denyRulesText', e.target.value),
                }),
              ),
            ),
            h('label', { className: 'dcg-label' }, t.protectedPathsLabel),
            h('textarea', {
              className: 'dcg-textarea',
              style: { minHeight: 72 },
              disabled: !snap.writable || saving,
              value: draft.protectedPathsText,
              onChange: (e) => updateField('protectedPathsText', e.target.value),
            }),
            h('div', { className: 'dcg-hint' }, t.rulesHint),
          ),

          h(
            'div',
            { className: 'dcg-card' },
            h('div', { className: 'dcg-card__head' }, h('h3', { className: 'dcg-card__title' }, t.verifyTitle)),
            h(
              'div',
              { className: 'dcg-switch-row', style: { paddingTop: 0 } },
              h(
                'div',
                { className: 'dcg-switch-row__copy' },
                h('div', { className: 'dcg-switch-row__title' }, t.verifyToggleLabel),
                h('div', { className: 'dcg-switch-row__desc' }, t.verifyToggleDesc),
                h(
                  'div',
                  { className: 'dcg-badges' },
                  h('span', { style: { fontSize: 11.5, color: 'var(--dsw-alias-label-secondary)' } }, t.verifyBuiltinLabel),
                  h('span', { className: 'dcg-badge' }, '.js / .mjs / .cjs (node --check)'),
                  h('span', { className: 'dcg-badge' }, '.json (JSON.parse)'),
                  h('span', { className: 'dcg-badge' }, '.py (py_compile)'),
                ),
              ),
              h(Toggle, {
                checked: draft.postEditVerify,
                disabled: !snap.writable || saving || !draft.enabled,
                onChange: (val) => updateField('postEditVerify', val),
              }),
            ),
            h(
              'div',
              { className: 'dcg-switch-row', style: { alignItems: 'center' } },
              h('div', { className: 'dcg-switch-row__title' }, t.verifyModeLabel),
              h(
                'div',
                { className: 'dcg-seg' },
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'dcg-seg__btn',
                    'data-active': draft.postEditMode === 'append' ? 'true' : 'false',
                    disabled: !snap.writable || saving || !draft.postEditVerify,
                    onClick: () => updateField('postEditMode', 'append'),
                  },
                  t.verifyModeAppend,
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'dcg-seg__btn',
                    'data-active': draft.postEditMode === 'block' ? 'true' : 'false',
                    disabled: !snap.writable || saving || !draft.postEditVerify,
                    onClick: () => updateField('postEditMode', 'block'),
                  },
                  t.verifyModeBlock,
                ),
              ),
            ),
            h(
              'div',
              { style: { marginTop: 10 } },
              h('label', { className: 'dcg-label' }, t.customVerifyLabel),
              h('input', {
                type: 'text',
                className: 'dcg-input',
                disabled: !snap.writable || saving || !draft.postEditVerify,
                value: draft.customVerifyCommand,
                placeholder: t.customVerifyPlaceholder,
                onChange: (e) => updateField('customVerifyCommand', e.target.value),
              }),
            ),
          ),

          h(
            'div',
            { className: 'dcg-foot' },
            h(
              'div',
              {
                className: feedback
                  ? `dcg-foot__status ${feedback.kind === 'ok' ? 'dcg-foot__status--ok' : 'dcg-foot__status--err'}`
                  : 'dcg-foot__status',
              },
              feedback ? feedback.text : null,
            ),
            h(
              'div',
              { className: 'dcg-foot__actions' },
              isDirty
                ? h(
                    'button',
                    {
                      type: 'button',
                      className: 'dcg-btn dcg-btn--ghost',
                      disabled: saving,
                      onClick: () => {
                        setFeedback(null)
                        setDraft(snap.config)
                      },
                    },
                    t.reset,
                  )
                : null,
              h(
                'button',
                {
                  type: 'button',
                  className: 'dcg-btn dcg-btn--primary',
                  disabled: !snap.writable || saving || !isDirty,
                  onClick: onSave,
                },
                saving ? t.saving : t.save,
              ),
            ),
          ),
          h('div', { className: 'dcg-tip' }, t.tip),
        )
      }
    }

    return {
      name: 'dsh-command-guard',
      inject: ['slots', 'locale', 'remote', 'remote.settings'],

      apply(ctx) {
        ctx.effect(installStyles)
        loadSettings(ctx)

        ctx.effect(() => {
          const disposers = []
          if (typeof ctx.remote?.$on === 'function') {
            try {
              disposers.push(ctx.remote.$on('settings/document-updated', () => loadSettings(ctx)))
            } catch {
              /* optional live reload */
            }
          }
          return () => {
            for (const d of disposers) d?.()
          }
        })

        const CommandGuardSettingsTab = makeSettingsTab(ctx)

        ctx.slots.inject('settings.section', () =>
          ctx.slots.register(
            {
              name: 'settings.section',
              id: SETTINGS_NS,
              order: 42,
              label: () => getCopy(ctx).tabLabel,
            },
            CommandGuardSettingsTab,
          ),
        )

        ctx.slots.inject('settings.section.icon', () =>
          ctx.slots.register(
            {
              name: 'settings.section.icon',
              id: SETTINGS_NS,
            },
            CommandGuardNavIcon,
          ),
        )
      },
    }
  },
})
