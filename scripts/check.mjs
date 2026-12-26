#!/usr/bin/env node
// Repo lint: frontmatter validity, name/dir match, line-count ceilings,
// reference depth, relative-link integrity, marketplace.json shape.
// No dependencies — plain node.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import { join, dirname, resolve } from 'node:path'

const root = resolve(dirname(new URL(import.meta.url).pathname), '..')
const errors = []
const fail = (msg) => errors.push(msg)

const CLAUDE_INTERNAL_KEYS = ['disable-model-invocation', 'allowed-tools', 'argument-hint']
const MAX_SKILL_LINES = 500
const MAX_DESCRIPTION = 1024

function parseFrontmatter(text, file) {
  if (!text.startsWith('---\n')) {
    fail(`${file}: missing frontmatter`)
    return null
  }
  const end = text.indexOf('\n---', 4)
  if (end === -1) {
    fail(`${file}: unterminated frontmatter`)
    return null
  }
  const block = text.slice(4, end)
  const fm = {}
  let current = null
  for (const line of block.split('\n')) {
    const m = line.match(/^([A-Za-z-]+):\s*(.*)$/)
    if (m) {
      current = m[1]
      fm[current] = m[2]
    } else if (current && /^\s+/.test(line)) {
      fm[current] += ' ' + line.trim()
    }
  }
  return fm
}

const skillsDir = join(root, 'skills')
const skillDirs = readdirSync(skillsDir).filter((d) => statSync(join(skillsDir, d)).isDirectory())
if (skillDirs.length === 0) fail('skills/: no skills found')

for (const dir of skillDirs) {
  const skillPath = join(skillsDir, dir, 'SKILL.md')
  if (!existsSync(skillPath)) {
    fail(`skills/${dir}: missing SKILL.md`)
    continue
  }
  const text = readFileSync(skillPath, 'utf8')
  const lines = text.split('\n').length
  if (lines > MAX_SKILL_LINES) fail(`skills/${dir}/SKILL.md: ${lines} lines (max ${MAX_SKILL_LINES})`)

  const fm = parseFrontmatter(text, `skills/${dir}/SKILL.md`)
  if (fm) {
    if (fm.name !== dir) fail(`skills/${dir}: frontmatter name "${fm.name}" != directory name`)
    if (!fm.description || fm.description.length < 40) fail(`skills/${dir}: description missing or too short`)
    if (fm.description && fm.description.length > MAX_DESCRIPTION) fail(`skills/${dir}: description exceeds ${MAX_DESCRIPTION} chars`)
    if (!fm.license) fail(`skills/${dir}: missing license field`)
    // A value written without quotes is YAML's plain scalar, and a plain scalar cannot hold ": " or " #"
    // or end in ":". A strict reader (the catalog CLI behind `npx skills add`) refuses the whole
    // frontmatter there and skips the skill without failing the install.
    for (const [key, value] of Object.entries(fm)) {
      if (/^(["']).*\1$/.test(value) || /^[|>]/.test(value)) continue
      const stop = value.match(/: | #|:$/)
      if (stop) {
        const at = value.slice(Math.max(0, stop.index - 30), stop.index + 12)
        fail(`skills/${dir}: frontmatter "${key}" holds "${stop[0]}" in an unquoted value (near "${at}"): a YAML reader stops there and the skill is skipped on install`)
      }
    }
    for (const key of CLAUDE_INTERNAL_KEYS) {
      if (key in fm) fail(`skills/${dir}: internal frontmatter key "${key}" must not ship`)
    }
  }

  // References: exactly one level deep — files directly in references/, no subdirs.
  const refsDir = join(skillsDir, dir, 'references')
  if (existsSync(refsDir)) {
    for (const entry of readdirSync(refsDir)) {
      if (statSync(join(refsDir, entry)).isDirectory()) {
        fail(`skills/${dir}/references/${entry}: references must be one level deep (no subdirectories)`)
      }
    }
  }

  // Relative links in SKILL.md and references must resolve.
  const mdFiles = [skillPath, ...(existsSync(refsDir) ? readdirSync(refsDir).filter((f) => f.endsWith('.md')).map((f) => join(refsDir, f)) : [])]
  for (const md of mdFiles) {
    const body = readFileSync(md, 'utf8')
    for (const m of body.matchAll(/\]\((?!https?:|#|mailto:)([^)\s]+)\)/g)) {
      const target = join(dirname(md), m[1].split('#')[0])
      if (!existsSync(target)) fail(`${md.replace(root + '/', '')}: broken link → ${m[1]}`)
    }
    // Backtick path references to references/ files must resolve too.
    for (const m of body.matchAll(/`references\/([A-Za-z0-9._-]+)`/g)) {
      if (!existsSync(join(skillsDir, dir, 'references', m[1]))) {
        fail(`${md.replace(root + '/', '')}: referenced file missing → references/${m[1]}`)
      }
    }
  }

  // Every skill needs eval scenarios.
  if (!existsSync(join(root, 'evals', dir, 'scenarios.md'))) {
    fail(`evals/${dir}/scenarios.md: missing (every skill ships with evals)`)
  }
}

// marketplace.json: valid JSON with the required shape.
try {
  const mp = JSON.parse(readFileSync(join(root, '.claude-plugin', 'marketplace.json'), 'utf8'))
  if (!mp.name || !mp.owner?.name || !Array.isArray(mp.plugins) || mp.plugins.length === 0) {
    fail('.claude-plugin/marketplace.json: missing name/owner/plugins')
  }
} catch (e) {
  fail(`.claude-plugin/marketplace.json: ${e.message}`)
}

// The plugin manifests: one version across all of them (release-please moves
// each), and each directory's own format, so a submission is not sent back
// for a field. Codex: developers.openai.com/plugins/deploy/submission.
// Cursor: cursor.com/docs/reference/plugins.
try {
  const version = readFileSync(join(root, 'version.txt'), 'utf8').trim()
  const read = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'))
  const claude = read('.claude-plugin/plugin.json')
  const market = read('.claude-plugin/marketplace.json')
  const codex = read('.codex-plugin/plugin.json')
  const cursor = read('.cursor-plugin/plugin.json')
  const portable = read('plugin.json')
  const gemini = read('gemini-extension.json')
  const antigravity = read('.antigravity-plugin/plugin.json')
  const agents = read('.agents/plugins/marketplace.json')
  const versions = {
    '.claude-plugin/plugin.json': claude.version,
    '.claude-plugin/marketplace.json (metadata)': market.metadata?.version,
    '.claude-plugin/marketplace.json (plugin)': market.plugins?.[0]?.version,
    '.codex-plugin/plugin.json': codex.version,
    '.cursor-plugin/plugin.json': cursor.version,
    'plugin.json': portable.version,
    'gemini-extension.json': gemini.version,
    '.antigravity-plugin/plugin.json': antigravity.version,
  }
  for (const [where, v] of Object.entries(versions)) {
    if (v !== version) fail(`${where}: version ${v}, version.txt says ${version}`)
  }

  // One line says what the plugin does, on every card that shows one.
  const descriptions = {
    '.claude-plugin/marketplace.json (metadata)': market.metadata?.description,
    '.claude-plugin/marketplace.json (plugin)': market.plugins?.[0]?.description,
    '.codex-plugin/plugin.json': codex.description,
    '.cursor-plugin/plugin.json': cursor.description,
    'plugin.json': portable.description,
    'gemini-extension.json': gemini.description,
    '.antigravity-plugin/plugin.json': antigravity.description,
  }
  for (const [where, text] of Object.entries(descriptions)) {
    if (text !== claude.description) fail(`${where}: description differs from .claude-plugin/plugin.json`)
  }
  if ((claude.description ?? '').length > 160) {
    fail(`.claude-plugin/plugin.json: description is a card's line, at most 160 characters (${claude.description.length})`)
  }

  // The portable manifest is Agent Plugins 1.0.0, whose schema is closed:
  // agent-plugins.org/schemas/1.0.0/plugin.schema.json. A list that takes
  // plugins by that schema sends back a file with any other field.
  const PORTABLE_SCHEMA = 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json'
  const PORTABLE_FIELDS = ['$schema', 'name', 'version', 'description', 'author', 'homepage', 'repository', 'license', 'keywords', 'extensions']
  if (portable.$schema !== PORTABLE_SCHEMA) fail(`plugin.json: $schema must be ${PORTABLE_SCHEMA}`)
  for (const field of Object.keys(portable)) {
    if (!PORTABLE_FIELDS.includes(field)) fail(`plugin.json: "${field}" is not a field of Agent Plugins 1.0.0`)
  }
  for (const [where, name] of Object.entries({
    '.codex-plugin/plugin.json': codex.name,
    '.cursor-plugin/plugin.json': cursor.name,
    'plugin.json': portable.name,
    'gemini-extension.json': gemini.name,
    '.antigravity-plugin/plugin.json': antigravity.name,
    '.agents/plugins/marketplace.json (plugin)': agents.plugins?.[0]?.name,
  })) {
    if (name !== claude.name) fail(`${where}: name ${name}, .claude-plugin/plugin.json says ${claude.name}`)
  }
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(claude.name ?? '')) fail('.claude-plugin/plugin.json: name must be lowercase kebab-case')

  // Antigravity: antigravity.google/schemas/v1/plugin.json.
  const suggested = antigravity.suggestedPrompts ?? []
  if (suggested.length > 3) fail(`.antigravity-plugin/plugin.json: at most three suggested prompts (${suggested.length})`)
  if (!antigravity.logo || antigravity.logo.startsWith('/') || !existsSync(join(root, antigravity.logo))) {
    fail('.antigravity-plugin/plugin.json: logo must be a relative path to a file in the repo')
  }

  // Codex reads a repository as a marketplace from this file:
  // developers.openai.com/plugins/build/plugins.
  if (!agents.name || !agents.interface?.displayName || !Array.isArray(agents.plugins) || agents.plugins.length === 0) {
    fail('.agents/plugins/marketplace.json: missing name, interface.displayName or plugins')
  }
  for (const entry of agents.plugins ?? []) {
    const path = typeof entry.source === 'string' ? entry.source : entry.source?.path
    if (!path?.startsWith('./') || path.includes('..') || !existsSync(join(root, path, '.codex-plugin', 'plugin.json'))) {
      fail(`.agents/plugins/marketplace.json: ${entry.name}: source must be a ./ path to a folder that holds .codex-plugin/plugin.json`)
    }
    if (!entry.policy?.installation || !entry.policy?.authentication || !entry.category) {
      fail(`.agents/plugins/marketplace.json: ${entry.name}: policy.installation, policy.authentication and category are required`)
    }
    if (entry.category !== codex.interface?.category) {
      fail(`.agents/plugins/marketplace.json: ${entry.name}: category differs from .codex-plugin/plugin.json`)
    }
  }

  // The hooks are Claude Code's, named by its manifest. Other clients load
  // hooks/hooks.json from a plugin's folder by themselves, in formats of their own.
  if (typeof claude.hooks !== 'string' || !claude.hooks.startsWith('./') || !existsSync(join(root, claude.hooks))) {
    fail('.claude-plugin/plugin.json: hooks must be a ./ path to a file in the repo')
  }
  if (existsSync(join(root, 'hooks', 'hooks.json'))) {
    fail('hooks/hooks.json: every client that finds this file runs it; the hooks live at the path the Claude manifest names')
  }
  const hosts = claude.network?.hosts
  if (!Array.isArray(hosts) || hosts.length === 0 || hosts.some((host) => typeof host !== 'string' || /[/:\s]/.test(host))) {
    fail('.claude-plugin/plugin.json: network.hosts must list the hosts the skills and the setup command reach, as bare host names')
  }

  const ui = codex.interface ?? {}
  if (!codex.author?.name) fail('.codex-plugin/plugin.json: author.name is required')
  if (!Array.isArray(ui.capabilities)) fail('.codex-plugin/plugin.json: interface.capabilities must be an array')
  for (const field of ['displayName', 'shortDescription']) {
    const text = ui[field] ?? ''
    if (!text || text.length > 30) fail(`.codex-plugin/plugin.json: interface.${field} is required, at most 30 characters (${text.length})`)
  }
  for (const field of ['longDescription', 'developerName', 'category']) {
    if (!ui[field]) fail(`.codex-plugin/plugin.json: interface.${field} is required`)
  }
  const prompts = [ui.defaultPrompt ?? []].flat()
  if (prompts.length > 3) fail(`.codex-plugin/plugin.json: at most three starter prompts (${prompts.length})`)
  for (const prompt of prompts) {
    if (prompt.length > 128) fail(`.codex-plugin/plugin.json: a starter prompt is over 128 characters`)
  }
  for (const field of ['composerIcon', 'logo']) {
    const file = ui[field]
    if (!file || !file.startsWith('./') || !existsSync(join(root, file))) {
      fail(`.codex-plugin/plugin.json: interface.${field} must be a ./ path to a file in the repo`)
    }
  }

  if (!/^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/.test(cursor.name ?? '')) {
    fail('.cursor-plugin/plugin.json: name must be lowercase kebab-case')
  }
  for (const field of ['skills', 'commands', 'logo']) {
    const path = cursor[field]
    if (typeof path !== 'string') continue
    if (path.startsWith('/') || path.includes('..') || !existsSync(join(root, path))) {
      fail(`.cursor-plugin/plugin.json: ${field} must be a relative path that exists (${path})`)
    }
  }
} catch (e) {
  fail(`plugin manifests: ${e.message}`)
}

if (errors.length) {
  console.error(`check failed (${errors.length}):`)
  for (const e of errors) console.error('  ✗ ' + e)
  process.exit(1)
}
console.log(`check passed: ${skillDirs.length} skills (${skillDirs.join(', ')})`)
