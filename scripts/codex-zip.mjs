#!/usr/bin/env node
// The archive Codex's plugin directory takes: the portable manifest, the
// Codex manifest, the skills and the icons, and nothing else. The directory
// does not take a package that holds lifecycle hooks
// (developers.openai.com/plugins/build/plugins), so the hooks, their scripts
// and the Claude Code command stay out, as do the other clients' manifests.
//
//   node scripts/codex-zip.mjs            # writes dist/vos-skills-codex-<version>.zip
//   node scripts/codex-zip.mjs --list     # says what would go in, writes nothing
//
// Plain node and the system `zip`. No dependencies.
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

/** What the package is made of, as paths from the repository's root. */
export const PACKAGE = ['plugin.json', '.codex-plugin/plugin.json', 'skills', 'assets', 'LICENSE', 'README.md']

/** Files a machine leaves behind, never part of a package. */
const LITTER = new Set(['.DS_Store', 'Thumbs.db'])

/** Every file under the package's paths, sorted, as paths from the root. */
export function packageFiles(from = root) {
  const files = []
  const walk = (path) => {
    const full = join(from, path)
    if (!existsSync(full)) throw new Error(`${path}: not in the repository`)
    if (statSync(full).isDirectory()) {
      for (const entry of readdirSync(full).sort()) {
        if (!LITTER.has(entry)) walk(join(path, entry))
      }
    } else files.push(path)
  }
  for (const path of PACKAGE) walk(path)
  return files
}

/** Why a list of files cannot be submitted, or null. */
export function refusal(files) {
  const hook = files.find((file) => file.split('/').includes('hooks') || file.endsWith('hooks.json'))
  if (hook) return `${hook}: a package for the directory holds no lifecycle hooks`
  if (!files.includes('.codex-plugin/plugin.json')) return '.codex-plugin/plugin.json is missing'
  if (!files.includes('plugin.json')) return 'plugin.json is missing'
  return null
}

function main() {
  const files = packageFiles()
  const why = refusal(files)
  if (why) {
    console.error(why)
    process.exit(1)
  }
  const manifest = JSON.parse(readFileSync(join(root, '.codex-plugin', 'plugin.json'), 'utf8'))
  for (const field of ['hooks', 'apps', 'mcpServers']) {
    if (field in manifest) {
      console.error(`.codex-plugin/plugin.json: "${field}" has no place in a skills package`)
      process.exit(1)
    }
  }
  if (process.argv.includes('--list')) {
    for (const file of files) console.log(file)
    console.log(`${files.length} files, nothing written`)
    return
  }

  const version = readFileSync(join(root, 'version.txt'), 'utf8').trim()
  const out = join(root, 'dist', `${manifest.name}-codex-${version}.zip`)
  const stage = mkdtempSync(join(tmpdir(), 'codex-zip-'))
  try {
    for (const file of files) {
      mkdirSync(dirname(join(stage, file)), { recursive: true })
      cpSync(join(root, file), join(stage, file))
    }
    mkdirSync(dirname(out), { recursive: true })
    rmSync(out, { force: true })
    // -X leaves out the machine's own file attributes; the list keeps the order.
    const zip = spawnSync('zip', ['-X', '-q', out, '-@'], { cwd: stage, input: files.join('\n') + '\n' })
    if (zip.error || zip.status !== 0) {
      console.error(zip.error ? `zip: ${zip.error.message}` : zip.stderr.toString())
      process.exit(1)
    }
  } finally {
    rmSync(stage, { recursive: true, force: true })
  }
  console.log(`${relative(root, out)}: ${files.length} files, ${statSync(out).size} bytes`)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
