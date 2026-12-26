// The package Codex's plugin directory takes, held with node's own test
// runner: what goes in it, that no hook does, and that the hooks stay Claude
// Code's by the path its manifest names.
//
//   node --test evals/plugin
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { PACKAGE, packageFiles, refusal } from '../../scripts/codex-zip.mjs'

const here = new URL('.', import.meta.url).pathname
const ROOT = join(here, '..', '..')
const read = (path) => JSON.parse(readFileSync(join(ROOT, path), 'utf8'))

describe('the Codex package', () => {
  const files = packageFiles(ROOT)

  it('holds both manifests and every skill', () => {
    assert.ok(files.includes('plugin.json'))
    assert.ok(files.includes('.codex-plugin/plugin.json'))
    for (const skill of readdirSync(join(ROOT, 'skills'))) {
      if (skill.startsWith('.')) continue
      assert.ok(files.includes(`skills/${skill}/SKILL.md`), skill)
    }
  })

  it('holds the icons the Codex manifest names', () => {
    const ui = read('.codex-plugin/plugin.json').interface
    for (const field of ['composerIcon', 'composerIconDark', 'logo', 'logoDark']) {
      assert.ok(files.includes(ui[field].replace(/^\.\//, '')), field)
    }
  })

  it('holds no hook, no hook script and no other client’s files', () => {
    assert.equal(refusal(files), null)
    for (const file of files) {
      assert.ok(PACKAGE.some((path) => file === path || file.startsWith(`${path}/`)), file)
      assert.ok(!file.startsWith('scripts/') && !file.startsWith('commands/'), file)
    }
  })

  it('is refused with a hook in it, by name', () => {
    assert.match(refusal([...files, 'hooks/claude-code.json']), /hooks\/claude-code\.json/)
    assert.match(refusal([...files, 'skills/x/hooks.json']), /hooks\.json/)
    assert.match(refusal(files.filter((file) => file !== 'plugin.json')), /plugin\.json is missing/)
  })
})

describe('the hooks', () => {
  it('are named by the Claude Code manifest, at a path no other client loads by itself', () => {
    const manifest = read('.claude-plugin/plugin.json')
    assert.equal(manifest.hooks, './hooks/claude-code.json')
    assert.ok(!existsSync(join(ROOT, 'hooks', 'hooks.json')))
    const { hooks } = read('hooks/claude-code.json')
    assert.deepEqual(Object.keys(hooks).sort(), ['SessionStart', 'Stop'])
  })

  it('are in no other manifest', () => {
    for (const path of ['plugin.json', 'gemini-extension.json', '.antigravity-plugin/plugin.json', '.codex-plugin/plugin.json']) {
      assert.ok(!('hooks' in read(path)), path)
    }
    assert.deepEqual(read('.cursor-plugin/plugin.json').hooks, { hooks: {} })
  })
})
