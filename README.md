<p align="center">
  <a href="https://vos.so/agents">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset=".github/assets/lockup-dark.svg">
      <img alt="vos skills" src=".github/assets/lockup-light.svg" height="56">
    </picture>
  </a>
</p>

<h3 align="center">Your coding agent makes the product video.</h3>

<p align="center">
  Skills that record your real product, cut the demo as data,<br>
  and keep it current with every release.
</p>

<p align="center">
  <a href="https://vos.so/agents">Website</a>
  &nbsp;·&nbsp;
  <a href="https://vos.so/docs/agents/install-the-skills">Docs</a>
  &nbsp;·&nbsp;
  <a href="https://github.com/vosjs/vos">Engine</a>
  &nbsp;·&nbsp;
  <a href="https://vos.so/llms.txt">llms.txt</a>
</p>

<p align="center">
  <a href="https://skills.sh/vosjs/skills"><img alt="skills.sh" src="https://skills.sh/b/vosjs/skills"></a>
  <a href="https://github.com/vosjs/skills/releases"><img alt="Release" src="https://img.shields.io/github/v/release/vosjs/skills?style=flat&color=0b0b0d&label=release"></a>
  <a href="./LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-0b0b0d?style=flat"></a>
</p>

<br>

<a href="https://vos.so/vos/an-agent-makes-the-flowboard-demo-mvpglmxs">
  <img alt="A Claude Code session records the Flowboard app, cuts the demo and pushes it, then the finished demo plays." src=".github/assets/hero.webp" width="100%">
</a>

<p align="center"><sub>A Claude Code session that had never seen this app was handed one line. It recorded the app, cut this demo and pushed it. <a href="https://vos.so/vos/an-agent-makes-the-flowboard-demo-mvpglmxs">Watch it with sound</a>.</sub></p>

<br>

## Install

```bash
npx skills add vosjs/skills
```

Works with any agent that reads [Agent Skills](https://agentskills.io): Claude Code, Codex, Cursor and more. Where an agent has plugins, the same skills install as one:

```bash
# Claude Code
/plugin marketplace add vosjs/skills
/plugin install vos-skills@vos-skills

# Codex: add the catalog, then install vos from the plugin list
codex plugin marketplace add vosjs/skills

# GitHub Copilot CLI
copilot plugin marketplace add vosjs/skills
copilot plugin install vos-skills@vos-skills

# Gemini CLI
gemini extensions install https://github.com/vosjs/skills

# Antigravity
agy plugin install https://github.com/vosjs/skills
```

Or from the CLI, which carries the same skills:

```bash
npm i -D @vosjs/cli && npx vos setup
```

## Ask for a video

Name the skill and say where the result goes:

```text
Record a demo video of this app with the product-video skill. Give me the vos.so link when it's done.
```

Nothing installed yet? Hand your agent this line instead. It tells you its plan, installs the CLI into the repo, records the app on your machine, and uploads only because you asked for a link.

```text
Record a demo video of this app with vosso. The steps are at https://vos.so/agent.md. Give me the vos.so link when it's done.
```

## The skills

**Product video**

| Skill | |
| --- | --- |
| [`product-video`](skills/product-video/SKILL.md) | Record and cut a demo of your website, web app or Mac app. |
| [`vos-cut`](skills/vos-cut/SKILL.md) | Cut a recording someone already made into a product video. |
| [`launch-kit`](skills/launch-kit/SKILL.md) | Turn one take into a release's videos, each verified against its channel's spec. |
| [`vos-migrate`](skills/vos-migrate/SKILL.md) | Make a Loom, Screen Studio, Cap or mp4 demo editable, so the next version is a re-render. |
| [`vos-footage`](skills/vos-footage/SKILL.md) | Hand Remotion or HyperFrames a clean, auto-zoomed clip of your product. |

**Programs**

| Skill | |
| --- | --- |
| [`vos-authoring`](skills/vos-authoring/SKILL.md) | Write vos animation programs from scratch. |
| [`vos-create`](skills/vos-create/SKILL.md) | Make programs in your own style, from the recipes in a vos.so folder. |
| [`vos-remix`](skills/vos-remix/SKILL.md) | Remix a program from the gallery and push it back as your own versions. |
| [`vos-port`](skills/vos-port/SKILL.md) | Port a Remotion or HyperFrames video into vos, with its words and colours as knobs. |
| [`vos-score`](skills/vos-score/SKILL.md) | Compose an original score, written as code and locked to the program's beat. |
| [`vos-image`](skills/vos-image/SKILL.md) | Draw an image as code: a poster, a print or an illustration that renders at any size and can become a loop. |

**Music**

`vos-score` scores a program. A track that stands alone, or one written for a recording, is composed with [`vos-compose`](https://github.com/vosjs/music/tree/main/skills/vos-compose), the music engine's own skill. It is versioned with the engine, so it comes with the CLI and not with this catalog: `npm i -D @vosjs/cli && npx vos setup` installs it beside the skills above.

Each `SKILL.md` lists what it needs: usually `@vosjs/cli` and a Chromium, sometimes ffmpeg or a vos.so key.

## How it works

- **Real footage.** The agent drives a real browser over your real product. The video shows software working, not an imitation of it.
- **Edits are data.** Every decision (zooms, trims, speed, captions, music) lives in `doc.json`. The agent patches JSON and renders again; nothing records twice.
- **Deterministic.** Same take, same document, same frames on any machine, so a video can be reviewed like a diff.

<details>
<summary><b>What the Claude Code plugin adds</b></summary>

<br>

- `/vos-skills:setup` installs `@vosjs/cli` into the repo when it is not there, runs that copy's `vos setup` (`npx --no-install vos setup`, never a `vos` fetched for the run) and reports the doctor's verdict in words. Setup writes the skills into the agent directories it finds, installs a Chromium when the machine has no browser, and adds one marked block to `AGENTS.md` (`CLAUDE.md` when only that exists). `npx vos setup --plan` shows all of it first and `npx vos setup --remove` undoes it.
- A `SessionStart` hook: in a repo whose `media/` holds a demo (`actions.json`, the cut `doc.json`, the tracked `vos.json`), one line of context says what the demo is, where it lives on vos.so, and the commands that re-record it.
- A `Stop` hook: when a session edited a file the demo's click script touches, one line says so and gives the re-record command. It never blocks.

Both hooks are plain Node with no dependencies (`scripts/`), read the repo's `media/` files and, at stop, the session's own transcript for the files it edited, write nothing and send nothing, are silent in a repo without `media/`, and are tested by `node --test evals/plugin`. They are Claude Code's alone: its manifest names `hooks/claude-code.json`, and no other client is pointed at that file.

The same eleven skills are packaged for Codex (`.codex-plugin/`, with `.agents/plugins/marketplace.json` as its catalog), Cursor (`.cursor-plugin/`), Gemini CLI (`gemini-extension.json`), Antigravity (`.antigravity-plugin/`) and any client that reads the [Agent Plugins](https://agent-plugins.org) format (`plugin.json`), without the hooks. `node scripts/codex-zip.mjs` writes the archive Codex's plugin directory takes, which holds no hooks.

`claude-directory/vosso` is the folder Claude's plugin directory lists: the same skills as text alone, without the hooks, the setup command and `vos-score`, which runs Python. `node scripts/claude-directory.mjs` makes it from `skills/`.

What the skills reach over the network is listed in the Claude manifest (`network.hosts`): vos.so and its asset host when you ask for a link or a hosted file, the npm registry for `@vosjs/cli`, the browser download when the machine has none, Python's package index for the two libraries `vos-score` composes with, and the hosts a render page loads its modules and an example's files from.

</details>

## Quality

Every skill ships eval scenarios in [`evals/`](evals/), run before each release on two model tiers. A launch-kit run ends on one number, the kit verifier's problem count, published with the release. When a run ships something ugly, that failure becomes a new scenario.

## Contributing

Issues and PRs welcome. Keep a `SKILL.md` under 500 lines with references one level deep, and run `node scripts/check.mjs` before pushing. After editing a skill, run `node scripts/claude-directory.mjs` and commit what it writes. A skill must match what the released CLI does: a claim the CLI can't honour is a bug. `skills/vos-port/references/elements-and-context.md` is generated: after an engine release run `node scripts/build-element-reference.mjs` (`--check` says whether it is stale) instead of editing it.

## License

[MIT](./LICENSE). The skills drive [`@vosjs/cli`](https://www.npmjs.com/package/@vosjs/cli), which is MIT too. [vos.so](https://vos.so) is the hosted product.
