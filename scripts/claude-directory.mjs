#!/usr/bin/env node
// The folder Claude's plugin directory lists: claude-directory/vosso.
//
// The directory takes hooks, scripts, pre-approved tools and any file that is
// not text or an image only from organizations it has verified
// (claude.com/docs/plugins/pre-submission-checklist), and it reads one folder.
// So the listing is a folder of its own, made from skills/: the skills as
// Markdown, a manifest, a README, the licence and the icon. The whole plugin
// stays what `/plugin marketplace add vosjs/skills` installs.
//
//   node scripts/claude-directory.mjs           # writes the folder again
//   node scripts/claude-directory.mjs --check   # says whether it is stale, writes nothing
//
// Edit skills/, never the folder. Plain node, no dependencies.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

/** Where the listing lives. The directory never lets a listing change its folder. */
export const FOLDER = 'claude-directory/vosso'

/** The release of the CLI the README has a person install. */
export const CLI_VERSION = '0.138.2'

/** Skills that cannot be text alone: vos-score runs the Python it ships with. */
export const LEFT_OUT = ['vos-score']

/** All the text in the folder together; the directory's ceiling is 500 KiB. */
export const MAX_TEXT_BYTES = 500 * 1024

const MISSING_CLI =
  "`vos` is the project's own copy of `@vosjs/cli`, at `node_modules/.bin/vos`. When it is not there, " +
  "ask the person to install it: the command is in this plugin's README."

/** A file that is code in skills/, and the page that carries it here. */
const PAGES = {
  'skills/vos-authoring/references/film-of-words.mjs': {
    page: 'skills/vos-authoring/references/film-of-words-program.md',
    title: 'A film of words, whole: a name and its claims',
    use: 'Save the program as `film/program.mjs` and its mark as `film/mark.svg`.',
    beside: ['skills/vos-authoring/references/film-of-words-mark.svg'],
  },
  'skills/vos-authoring/references/film-of-words-bar.mjs': {
    page: 'skills/vos-authoring/references/film-of-words-bar-program.md',
    title: 'A film of words, whole: a before and an after',
    use: 'Save the program as `film/program.mjs`.',
  },
  'skills/vos-image/references/print.program.mjs': {
    page: 'skills/vos-image/references/print-program.md',
    title: 'A two-ink print, whole',
    use: 'Save the program as `image/program.mjs`.',
  },
  'skills/vos-image/references/ink.program.mjs': {
    page: 'skills/vos-image/references/ink-program.md',
    title: 'Ink in water, whole',
    use: 'Save the program as `image/program.mjs`.',
  },
  'skills/vos-port/references/intro-port.mjs': {
    page: 'skills/vos-port/references/intro-port-program.md',
    title: "The Remotion showreel's intro scene, ported",
    use: 'Save the program as `intro-port.mjs`; running it with node writes a `config.json` beside it.',
  },
}

const SETUP = (comment) => [`\`\`\`bash\nnpm i -D @vosjs/cli${comment}\n\`\`\``, MISSING_CLI]

const CLAIM_CURL = (indent, title, prompt) =>
  [
    '',
    '# No CLI, or an older one? The same thing over plain HTTP:',
    'curl -s -X POST https://vos.so/api/claim \\',
    "  -H 'content-type: application/json' \\",
    `  -d '{"title": "${title}", ${prompt}"config": <the VosConfigJson>}'`,
    '# → { "claimUrl": "https://vos.so/claim/…", "expiresAt": "…" }',
  ]
    .map((line) => (line ? indent + line : line))
    .join('\n') + '\n'

/**
 * What a page says differently here, as [the words in skills/, the words here].
 * Words that are no longer in skills/ stop the build, so an edit there is
 * looked at again rather than shipped as it is.
 */
const REWRITES = {
  'skills/launch-kit/SKILL.md': [SETUP('    # the vos CLI (take pipeline included)')],
  'skills/vos-create/SKILL.md': [SETUP('   # folder, fetch, check, still, render, push')],
  'skills/vos-cut/SKILL.md': [SETUP('   # fetch, digest, plan, frames, render, push, pull')],
  'skills/product-video/SKILL.md': [
    ['```bash\nnpm i -D @vosjs/cli\nnpx vos setup\n```', MISSING_CLI],
    ['One command, one package: `@vosjs/cli` is', '`@vosjs/cli` is'],
    [
      `that still lists it can drop it.) \`npx vos setup\` (0.48 and later) readies
the machine. What it writes: the vos skills into the agent directories it finds, a Chromium
when no browser is found, and one marked block in \`AGENTS.md\` (\`CLAUDE.md\` when only that exists);
\`npx vos setup --plan\` shows all of it first and \`--remove\` undoes it (0.96 and later). It ends with
\`vos doctor\`, which says in words what is ready and what to do next (\`--url <dev server>\` checks the
product answers). On an older CLI, or to check by hand:`,
      `that still lists it can drop it.) \`vos doctor\` says in words what is ready
and what to do next (\`--url <dev server>\` checks the product answers). What it looks for:`,
    ],
    [
      '`npx playwright install chromium` or point `VOS_BROWSER_PATH` at one.',
      'ask the person to install Google Chrome, or point `VOS_BROWSER_PATH` at one.',
    ],
  ],
  'skills/product-video/references/sessions.md': [
    ['x-vercel-protection-bypass=$TOKEN` (0.43 and later):', 'x-vercel-protection-bypass=YOUR_BYPASS_VALUE` (0.43 and later):'],
    ['the token comes from the shell, never from the script.', 'the value comes from the person\'s shell, never from the script.'],
    ['`npx playwright test --project=setup`', '`node_modules/.bin/playwright test --project=setup`'],
    ['`npx playwright open --channel chrome', '`node_modules/.bin/playwright open --channel chrome'],
  ],
  'skills/product-video/references/troubleshooting.md': [
    [
      '`npx playwright install chromium`, or set `VOS_BROWSER_PATH`',
      'ask the person to install Google Chrome, or set `VOS_BROWSER_PATH`',
    ],
    [
      'stranger. One `curl -sI <url>` before you script tells you the same thing\n  sooner:',
      "stranger. Reading the page's response headers before you script tells you\n  the same thing sooner:",
    ],
  ],
  'skills/vos-authoring/SKILL.md': [
    ["Everything is the CLI's (`npm i -D @vosjs/cli`, run as `npx vos`); nothing\nelse needs installing:", `Everything is the CLI's. ${MISSING_CLI}`],
    [CLAIM_CURL('', '…', '"prompt": "<their prompt>", '), ''],
  ],
  'skills/vos-image/SKILL.md': [
    ['Needs `@vosjs/cli` (`npm i -D @vosjs/cli`) and a Chromium (`npx vos doctor`\nsays whether one is there).', `Needs \`@vosjs/cli\` and a Chromium (\`vos doctor\` says whether one is there).\n${MISSING_CLI}`],
    ['cp <this skill>/references/print.program.mjs image/program.mjs\n', '# image/program.mjs holds the program from references/print-program.md\n'],
  ],
  'skills/vos-remix/SKILL.md': [
    SETUP('   # the fetch/check/push/pull loop'),
    [CLAIM_CURL('   ', 'My remix', ''), ''],
  ],
  'skills/vos-port/SKILL.md': [
    ['`npx remotion render <id>', '`node_modules/.bin/remotion render <id>'],
    ['`npx hyperframes render`', '`node_modules/.bin/hyperframes render`'],
    ['read the same way, so run `npm install` in it\n   first:', "read the same way, so its\n   dependencies must be installed (ask the person when they are not):"],
  ],
  'skills/vos-port/references/hyperframes.md': [['`npx hyperframes render`', '`node_modules/.bin/hyperframes render`']],
}

/** What no skill in the folder may say: a step that fetches a program, or a request made from a shell. */
export const REFUSED = [
  [/\bnpx\b|\bbunx\b|\buvx\b|\bpnpm dlx\b/, 'names a package launcher'],
  [/\b(npm|pnpm|yarn|bun) (i|install|add|ci)\b/, 'installs a package'],
  [/\bpip3? install\b|\bbrew install\b|\bplaywright install\b/, 'installs a program'],
  [/\b(curl|wget) /, 'makes a request from a shell'],
]

function readText(path) {
  return readFileSync(join(root, path), 'utf8')
}

/** One example program as a page: what it is, then its files in fenced blocks. */
function programPage(path, { title, use, beside = [] }) {
  const block = (file) => {
    const body = local(readText(file)).trimEnd()
    if (body.includes('```')) throw new Error(`${file}: holds a code fence, so it cannot stand inside one`)
    return `\`\`\`${file.endsWith('.svg') ? 'svg' : 'js'}\n${body}\n\`\`\``
  }
  const rest = beside.map((file) => `\n\nIts mark, \`${file.split('/').pop()}\`:\n\n${block(file)}`)
  return `# ${title}\n\n${use}\n\n${block(path)}${rest.join('')}\n`
}

/** The project's own `vos`, and the page a program moved to. */
function local(text) {
  let out = text.replace(/\bnpx vos\b/g, 'vos')
  for (const [from, { page }] of Object.entries(PAGES)) {
    const name = (path) => path.split('/').pop()
    out = out.replaceAll(`\`${name(from)}\``, `\`${name(page)}\``).replaceAll(`references/${name(from)}`, `references/${name(page)}`)
  }
  return out
}

function skillPage(path) {
  let text = readText(path)
  for (const [from, to] of REWRITES[path] ?? []) {
    if (!text.includes(from)) throw new Error(`${path}: these words are gone, so REWRITES needs another look:\n${from}`)
    text = text.replace(from, () => to)
  }
  return local(text)
}

function walk(path) {
  if (!statSync(join(root, path)).isDirectory()) return [path]
  return readdirSync(join(root, path)).filter((name) => name !== '.DS_Store').sort().flatMap((name) => walk(`${path}/${name}`))
}

function manifest(skills) {
  const whole = JSON.parse(readText('.claude-plugin/plugin.json'))
  return {
    name: 'vosso',
    displayName: 'vosso: video made as code',
    description: 'Record your real product, or write a film or an image as code. vosso runs no model: your agent writes it, vos renders it.',
    version: readText('version.txt').trim(),
    author: whole.author,
    homepage: whole.homepage,
    repository: whole.repository,
    // The directory otherwise reads the support link out of the README's prose.
    supportUrl: `${whole.repository}/issues`,
    license: whole.license,
    keywords: whole.keywords.filter((word) => !['music', 'soundtrack'].includes(word)),
    skills: skills.map((name) => `./skills/${name}`),
  }
}

const readme = () => `# vosso: video made as code

Your coding agent makes the product video. These skills have Claude record
your real product in a real browser, cut the recording as data, and render it
again whenever the product changes. They also cover films and images written
as programs. vosso runs no model of its own: your agent writes the work, and
the open-source \`vos\` command renders it on your machine.

## The skills

- \`product-video\`: record and cut a demo of a website, a web app or a Mac app.
- \`vos-cut\`: cut a recording someone already made.
- \`launch-kit\`: turn one take into the videos of a release.
- \`vos-migrate\`: make a Loom, Screen Studio, Cap or mp4 demo editable.
- \`vos-footage\`: hand Remotion or HyperFrames a clean clip of the product.
- \`vos-authoring\`: write a vos program, including a film of words.
- \`vos-create\`: write programs in the style of a vos.so folder of yours.
- \`vos-remix\`: change a public program and push it as your own version.
- \`vos-port\`: port a Remotion or HyperFrames video into vos.
- \`vos-image\`: draw a poster, a print or an illustration as code.

## Before you start

The plugin holds text only: no hooks, no scripts, no servers. The skills do
not install anything. Run this yourself, once, in the project:

\`\`\`bash
npm install --save-dev --save-exact @vosjs/cli@${CLI_VERSION}
\`\`\`

Recording and rendering also need Google Chrome or a Chromium. Some checks
use ffmpeg when it is there.

Then ask Claude: "Record a demo video of this app with the product-video skill."

## What runs, and what leaves your machine

- Claude runs the \`vos\` command you installed. It opens a browser on the
  address you ask for, and writes the recording, the cut and the rendered
  file into your project.
- A recording stays on your machine. It is uploaded only when you ask for a
  hosted link: \`vos push\` then sends it to your own vos.so account, or to a
  claim link that lasts 72 hours when you have no account.
- Hosted work is private until you share or publish it yourself on vos.so. It
  stays until you delete it.
- A page being rendered loads its modules from esm.sh or cdn.jsdelivr.net,
  and a file a program names from where the program says, such as
  assets.vos.so or dl.polyhaven.org.
- The \`vos\` command sends no telemetry. When you are signed in it uses the
  key \`vos login\` saved for vos.so, or \`VOS_API_KEY\` when you set one, and
  the skills say never to print it.
- For a product behind a login, the skills ask for a session of a test
  account and never for a password.

Privacy policy: https://vos.so/privacy

## The whole plugin

The version in the project's own marketplace adds a setup command, two
reminders for a repository that holds a demo, and a skill that composes a
score. Install that one or this one, not both, or Claude sees the same skills
twice:

\`\`\`text
/plugin marketplace add vosjs/skills
/plugin install vos-skills@vos-skills
\`\`\`

The source is at https://github.com/vosjs/skills and is MIT licensed. Report a
problem at https://github.com/vosjs/skills/issues
`

/** Every file of the folder, by its path inside it. */
export function folderFiles() {
  const skills = readdirSync(join(root, 'skills'))
    .filter((name) => statSync(join(root, 'skills', name)).isDirectory() && !LEFT_OUT.includes(name))
    .sort()
  const files = new Map([
    ['.claude-plugin/icon.png', readFileSync(join(root, 'assets/logo.png'))],
    ['.claude-plugin/plugin.json', JSON.stringify(manifest(skills), null, 2) + '\n'],
    ['LICENSE', readText('LICENSE')],
    ['README.md', readme()],
  ])
  const carried = new Set(Object.values(PAGES).flatMap(({ beside = [] }) => beside))
  for (const path of skills.flatMap((name) => walk(`skills/${name}`))) {
    if (carried.has(path)) continue
    if (PAGES[path]) files.set(PAGES[path].page, programPage(path, PAGES[path]))
    else if (path.endsWith('.md')) files.set(path, skillPage(path))
    else throw new Error(`${path}: the directory takes text and images only; give it a page in PAGES or leave the skill out`)
  }
  return files
}

/** Why the folder cannot be listed, a line a reason. */
export function problems(files) {
  const found = []
  let bytes = 0
  for (const [path, body] of files) {
    if (path.endsWith('.png')) continue
    bytes += Buffer.byteLength(body)
    if (!path.startsWith('skills/')) continue
    body.split('\n').forEach((line, i) => {
      for (const [pattern, why] of REFUSED) if (pattern.test(line)) found.push(`${path}:${i + 1}: ${why}: ${line.trim()}`)
    })
  }
  if (bytes > MAX_TEXT_BYTES) found.push(`${bytes} bytes of text, over the directory's ${MAX_TEXT_BYTES}`)
  return found
}

/** The paths where the folder on disk differs from what skills/ makes. */
export function stale(files) {
  const onDisk = existsSync(join(root, FOLDER)) ? walk(FOLDER).map((path) => path.slice(FOLDER.length + 1)) : []
  const changed = [...files].filter(([path, body]) => {
    const full = join(root, FOLDER, path)
    return !existsSync(full) || !readFileSync(full).equals(Buffer.from(body))
  })
  return [...changed.map(([path]) => path), ...onDisk.filter((path) => !files.has(path))].sort()
}

function main() {
  const files = folderFiles()
  const why = problems(files)
  if (why.length) {
    console.error(`${FOLDER} cannot be listed:\n  ${why.join('\n  ')}`)
    process.exit(1)
  }
  if (process.argv.includes('--check')) {
    const old = stale(files)
    if (old.length) {
      console.error(`${FOLDER} is stale, run node scripts/claude-directory.mjs:\n  ${old.join('\n  ')}`)
      process.exit(1)
    }
    console.log(`${FOLDER} is current: ${files.size} files`)
    return
  }
  rmSync(join(root, FOLDER), { recursive: true, force: true })
  for (const [path, body] of files) {
    const full = join(root, FOLDER, path)
    mkdirSync(dirname(full), { recursive: true })
    writeFileSync(full, body)
  }
  console.log(`${FOLDER}: ${files.size} files written`)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
