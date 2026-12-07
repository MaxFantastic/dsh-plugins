/**
 * Post-edit automatic verification helpers for dsh-command-guard.
 * Runs fast syntax checks (and optional custom verify command) without interpolating
 * file paths into a shell.
 */
import fs from 'node:fs'
import path from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)

function truncateText(text, maxLen = 1200) {
  const clean = String(text || '').trim()
  if (clean.length <= maxLen) return clean
  return clean.slice(0, maxLen) + '\n... [truncated]'
}

async function runExec(bin, args, cwd, signal, timeout) {
  try {
    await execFileAsync(bin, args, {
      cwd,
      signal,
      timeout,
      windowsHide: true,
      maxBuffer: 512 * 1024,
    })
    return { ok: true }
  } catch (err) {
    if (err?.code === 'ENOENT') {
      return { ok: true, skipped: true }
    }
    const detail = [err?.stderr, err?.stdout, err?.message]
      .filter((part) => typeof part === 'string' && part.trim())
      .join('\n')
    return { ok: false, message: truncateText(detail || String(err)) }
  }
}

async function checkPythonSyntax(absPath, cwd, signal) {
  for (const pyBin of ['python', 'python3']) {
    try {
      await execFileAsync(pyBin, ['-m', 'py_compile', absPath], {
        cwd,
        signal,
        timeout: 4000,
        windowsHide: true,
        maxBuffer: 512 * 1024,
      })
      return { ok: true }
    } catch (err) {
      if (err?.code === 'ENOENT') continue
      const detail = [err?.stderr, err?.stdout, err?.message]
        .filter((part) => typeof part === 'string' && part.trim())
        .join('\n')
      return { ok: false, message: truncateText(detail || String(err)) }
    }
  }
  return { ok: true, skipped: true }
}

/**
 * Run built-in fast syntax checks (and optional custom verify command) on edited paths.
 * @param {readonly string[]} filePaths
 * @param {string} cwd
 * @param {{ customVerifyCommand?: string }} config
 * @param {AbortSignal} [signal]
 */
export async function runPostEditVerification(filePaths, cwd, config = {}, signal) {
  const baseDir = cwd || process.cwd()
  const resolved = []
  const seen = new Set()

  for (const raw of filePaths || []) {
    if (!raw || typeof raw !== 'string') continue
    const abs = path.isAbsolute(raw) ? path.normalize(raw) : path.resolve(baseDir, raw)
    const key = process.platform === 'win32' ? abs.toLowerCase() : abs
    if (seen.has(key)) continue
    seen.add(key)
    if (fs.existsSync(abs) && fs.statSync(abs).isFile()) {
      resolved.push({ raw, abs })
    }
  }

  let checkedCount = 0
  const failures = []

  for (const { raw, abs } of resolved) {
    if (signal?.aborted) break
    const ext = path.extname(abs).toLowerCase()
    if (ext === '.js' || ext === '.mjs' || ext === '.cjs') {
      checkedCount++
      const res = await runExec(process.execPath, ['--check', abs], baseDir, signal, 4000)
      if (!res.ok) {
        failures.push({ file: raw, tool: 'node --check', message: res.message })
      }
    } else if (ext === '.json') {
      checkedCount++
      try {
        JSON.parse(fs.readFileSync(abs, 'utf8'))
      } catch (err) {
        failures.push({ file: raw, tool: 'JSON.parse', message: truncateText(err?.message || String(err)) })
      }
    } else if (ext === '.py') {
      const res = await checkPythonSyntax(abs, baseDir, signal)
      if (!res.skipped) {
        checkedCount++
        if (!res.ok) {
          failures.push({ file: raw, tool: 'py_compile', message: res.message })
        }
      }
    }
  }

  const customCmd = typeof config?.customVerifyCommand === 'string' ? config.customVerifyCommand.trim() : ''
  if (customCmd && resolved.length > 0 && !signal?.aborted) {
    checkedCount++
    const shellBin = process.platform === 'win32' ? 'cmd.exe' : 'sh'
    const shellArgs = process.platform === 'win32' ? ['/d', '/s', '/c', customCmd] : ['-c', customCmd]
    const res = await runExec(shellBin, shellArgs, baseDir, signal, 10000)
    if (!res.ok) {
      failures.push({ file: '(custom verify)', tool: customCmd, message: res.message })
    }
  }

  return { checkedCount, failures }
}

export function formatVerificationReport(report) {
  if (!report || !Array.isArray(report.failures) || report.failures.length === 0) return ''
  const lines = [
    `[dsh-command-guard] Post-edit verification found ${report.failures.length} issue(s):`,
  ]
  for (const item of report.failures) {
    lines.push(`- ${item.file} (${item.tool}):\n  ${String(item.message || '').replace(/\n/g, '\n  ')}`)
  }
  return lines.join('\n')
}
