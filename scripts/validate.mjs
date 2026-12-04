import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PACKAGES_DIR = path.join(ROOT_DIR, 'packages')

function fail(errors, msg) {
  errors.push(msg)
}

function collectExportTargets(exportsField) {
  const targets = []
  if (typeof exportsField === 'string') {
    targets.push(exportsField)
    return targets
  }
  if (exportsField && typeof exportsField === 'object') {
    for (const val of Object.values(exportsField)) {
      targets.push(...collectExportTargets(val))
    }
  }
  return targets
}

function findJsFiles(dir) {
  const out = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git') continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      out.push(...findJsFiles(full))
    } else if (entry.isFile() && (entry.name.endsWith('.js') || entry.name.endsWith('.mjs'))) {
      out.push(full)
    }
  }
  return out
}

function validatePackage(pkgDirName) {
  const errors = []
  const pkgDir = path.join(PACKAGES_DIR, pkgDirName)
  const pkgJsonPath = path.join(pkgDir, 'package.json')

  if (!fs.existsSync(pkgJsonPath)) {
    fail(errors, `[${pkgDirName}] Missing package.json`)
    return errors
  }

  let pkg
  try {
    pkg = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf8'))
  } catch (err) {
    fail(errors, `[${pkgDirName}] Invalid package.json: ${err.message}`)
    return errors
  }

  for (const key of ['name', 'version', 'description', 'license', 'main', 'exports', 'files']) {
    if (pkg[key] === undefined || pkg[key] === null || pkg[key] === '') {
      fail(errors, `[${pkgDirName}] Missing required field: ${key}`)
    }
  }

  if (pkg.name && pkg.name !== pkgDirName) {
    fail(errors, `[${pkgDirName}] package.json name "${pkg.name}" does not match directory "${pkgDirName}"`)
  }

  if (!pkg.engines || typeof pkg.engines.dsh !== 'string' || !pkg.engines.dsh.trim()) {
    fail(errors, `[${pkgDirName}] Missing required field: engines.dsh`)
  }

  const patchRel = pkg.dsh?.bundle?.patch
  if (typeof patchRel !== 'string' || !patchRel.trim()) {
    fail(errors, `[${pkgDirName}] Missing required field: dsh.bundle.patch`)
  }

  if (typeof pkg.main === 'string') {
    const mainPath = path.resolve(pkgDir, pkg.main)
    if (!fs.existsSync(mainPath)) {
      fail(errors, `[${pkgDirName}] main target does not exist: ${pkg.main}`)
    }
  }

  for (const target of collectExportTargets(pkg.exports)) {
    if (target.includes('*')) continue
    const absTarget = path.resolve(pkgDir, target)
    if (!fs.existsSync(absTarget)) {
      fail(errors, `[${pkgDirName}] exports target does not exist: ${target}`)
    }
  }

  if (Array.isArray(pkg.files)) {
    for (const entry of pkg.files) {
      if (typeof entry !== 'string' || entry.includes('*')) continue
      const absEntry = path.resolve(pkgDir, entry)
      if (!fs.existsSync(absEntry)) {
        fail(errors, `[${pkgDirName}] files entry does not exist: ${entry}`)
      }
    }
  } else if (pkg.files !== undefined) {
    fail(errors, `[${pkgDirName}] files field must be an array`)
  }

  if (typeof patchRel === 'string' && patchRel.trim()) {
    const patchPath = path.resolve(pkgDir, patchRel)
    if (!fs.existsSync(patchPath)) {
      fail(errors, `[${pkgDirName}] dsh.bundle.patch file does not exist: ${patchRel}`)
    } else {
      const patchText = fs.readFileSync(patchPath, 'utf8').trim()
      if (!patchText) {
        fail(errors, `[${pkgDirName}] dsh.bundle.patch file is empty: ${patchRel}`)
      } else if (pkg.name && !patchText.includes(pkg.name)) {
        fail(errors, `[${pkgDirName}] ${patchRel} does not reference plugin package name "${pkg.name}"`)
      }
    }
  }

  const jsFiles = findJsFiles(pkgDir)
  for (const jsFile of jsFiles) {
    try {
      execFileSync(process.execPath, ['--check', jsFile], { stdio: 'pipe' })
    } catch (err) {
      const stderr = err.stderr ? err.stderr.toString('utf8').trim() : err.message
      fail(errors, `[${pkgDirName}] Syntax check failed for ${path.relative(pkgDir, jsFile)}: ${stderr}`)
    }
  }

  return errors
}

function main() {
  if (!fs.existsSync(PACKAGES_DIR)) {
    console.error(`Missing packages directory: ${PACKAGES_DIR}`)
    process.exit(1)
  }

  const pkgDirs = fs
    .readdirSync(PACKAGES_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort()

  if (pkgDirs.length === 0) {
    console.error('No plugin packages found under packages/.')
    process.exit(1)
  }

  const allErrors = []
  for (const pkgDirName of pkgDirs) {
    const errs = validatePackage(pkgDirName)
    if (errs.length === 0) {
      console.log(`OK   ${pkgDirName}`)
    } else {
      console.error(`FAIL ${pkgDirName}`)
      for (const e of errs) console.error(`  - ${e}`)
      allErrors.push(...errs)
    }
  }

  if (allErrors.length > 0) {
    console.error(`\nValidation failed with ${allErrors.length} error(s).`)
    process.exit(1)
  }

  console.log(`\nValidated ${pkgDirs.length} plugin package(s) successfully.`)
}

main()
