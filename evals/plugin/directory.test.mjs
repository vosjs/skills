// The folder Claude's plugin directory lists, held with node's own test
// runner: text and one icon, nothing that runs, and no step that installs.
//
//   node --test evals/plugin
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { FOLDER, LEFT_OUT, folderFiles, problems, stale } from '../../scripts/claude-directory.mjs'

const ROOT = join(new URL('.', import.meta.url).pathname, '..', '..')
const files = folderFiles()
const manifest = JSON.parse(files.get('.claude-plugin/plugin.json'))

describe('the Claude directory folder', () => {
  it('is what skills/ makes today', () => {
    assert.deepEqual(stale(files), [])
  })

  it('holds Markdown, the manifest, the licence and the icon, and nothing else', () => {
    for (const path of files.keys()) {
      assert.ok(path.endsWith('.md') || ['LICENSE', '.claude-plugin/plugin.json', '.claude-plugin/icon.png'].includes(path), path)
    }
  })

  it('names no hook, tool list, server or field the directory does not take', () => {
    const fields = ['name', 'displayName', 'description', 'version', 'author', 'homepage', 'repository', 'supportUrl', 'license', 'keywords', 'skills']
    assert.deepEqual(Object.keys(manifest), fields)
    for (const [path, body] of files) {
      if (path.endsWith('SKILL.md')) assert.doesNotMatch(body.split('\n---')[0], /allowed-tools/, path)
    }
  })

  it('has every skill but the ones that run a script', () => {
    const all = readdirSync(join(ROOT, 'skills')).filter((name) => !name.startsWith('.') && !LEFT_OUT.includes(name))
    assert.deepEqual(manifest.skills, all.sort().map((name) => `./skills/${name}`))
    for (const [path, body] of files) if (path.startsWith('skills/')) assert.doesNotMatch(body, /vos-score/, path)
  })

  it('carries the release every other manifest carries, moved by the release', () => {
    assert.equal(manifest.version, readFileSync(join(ROOT, 'version.txt'), 'utf8').trim())
    const config = JSON.parse(readFileSync(join(ROOT, 'release-please-config.json'), 'utf8'))
    assert.ok(config.packages['.']['extra-files'].some(({ path }) => path === `${FOLDER}/.claude-plugin/plugin.json`))
  })

  it('points at pages that are in the folder', () => {
    for (const [path, body] of files) {
      if (!path.endsWith('.md') || path === 'README.md') continue
      const skill = path.split('/').slice(0, 2).join('/')
      for (const [, name] of body.matchAll(/`references\/([A-Za-z0-9._-]+)`/g)) {
        assert.ok(files.has(`${skill}/references/${name}`), `${path} → references/${name}`)
      }
    }
  })

  it('is refused with a step that installs or fetches a program, by line', () => {
    assert.deepEqual(problems(files), [])
    for (const line of ['npx vos setup', 'npm i -D @vosjs/cli', 'npx playwright install chromium', 'curl -s https://vos.so']) {
      assert.match(problems(new Map([['skills/x/SKILL.md', `ok\n${line}`]]))[0], /skills\/x\/SKILL\.md:2/)
    }
  })

  it('leaves the example programs whole', () => {
    const page = files.get('skills/vos-image/references/print-program.md')
    const code = page.match(/```js\n([\s\S]*?)\n```/)[1]
    const source = readFileSync(join(ROOT, 'skills/vos-image/references/print.program.mjs'), 'utf8').trimEnd()
    assert.equal(code, source.replace(/\bnpx vos\b/g, 'vos').replaceAll('references/print.program.mjs', 'references/print-program.md'))
    assert.ok(existsSync(join(ROOT, dirname(FOLDER))))
  })
})
