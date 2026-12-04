import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync, spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PACKAGES_DIR = path.join(ROOT_DIR, 'packages')
const DIST_DIR = path.join(ROOT_DIR, 'dist')

function parseArgs(argv) {
  let pluginName = ''
  let pnpmScript = ''
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--pnpm' && i + 1 < argv.length) {
      pnpmScript = argv[++i]
    } else if (!arg.startsWith('-') && !pluginName) {
      pluginName = arg
    }
  }
  return { pluginName, pnpmScript }
}

function hasNpm() {
  const res = spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['--version'], {
    stdio: 'ignore',
    shell: process.platform === 'win32',
  })
  return res.status === 0
}

function main() {
  const { pluginName, pnpmScript } = parseArgs(process.argv.slice(2))
  if (!pluginName) {
    console.error('Usage: node scripts/pack-plugin.mjs <plugin-name> [--pnpm <path-to-pnpm.cjs>]')
    process.exit(1)
  }

  const pkgDir = path.join(PACKAGES_DIR, pluginName)
  const pkgJsonPath = path.join(pkgDir, 'package.json')
  if (!fs.existsSync(pkgJsonPath)) {
    console.error(`Plugin package not found: ${pkgJsonPath}`)
    process.exit(1)
  }

  const pkg = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf8'))
  const expectedTarballName = `${pkg.name}-${pkg.version}.tgz`

  fs.mkdirSync(DIST_DIR, { recursive: true })

  if (pnpmScript) {
    execFileSync(process.execPath, [pnpmScript, 'pack', '--pack-destination', DIST_DIR], {
      cwd: pkgDir,
      stdio: 'inherit',
    })
  } else if (hasNpm()) {
    execFileSync(
      process.platform === 'win32' ? 'npm.cmd' : 'npm',
      ['pack', '--pack-destination', DIST_DIR],
      {
        cwd: pkgDir,
        stdio: 'inherit',
        shell: process.platform === 'win32',
      }
    )
  } else {
    console.error('Neither npm nor --pnpm <pnpm.cjs> is available to pack the plugin.')
    process.exit(1)
  }

  const tarballPath = path.join(DIST_DIR, expectedTarballName)
  if (!fs.existsSync(tarballPath)) {
    console.error(`Expected tarball was not created: ${tarballPath}`)
    process.exit(1)
  }

  const digest = crypto.createHash('sha256').update(fs.readFileSync(tarballPath)).digest('hex')
  const shaPath = `${tarballPath}.sha256`
  fs.writeFileSync(shaPath, `${digest}  ${expectedTarballName}\n`, 'utf8')

  console.log(`TARBALL=${tarballPath}`)
  console.log(`SHA256=${shaPath}`)
}

main()
