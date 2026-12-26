# vosso: video made as code

Your coding agent makes the product video. These skills have Claude record
your real product in a real browser, cut the recording as data, and render it
again whenever the product changes. They also cover films and images written
as programs. vosso runs no model of its own: your agent writes the work, and
the open-source `vos` command renders it on your machine.

## The skills

- `product-video`: record and cut a demo of a website, a web app or a Mac app.
- `vos-cut`: cut a recording someone already made.
- `launch-kit`: turn one take into the videos of a release.
- `vos-migrate`: make a Loom, Screen Studio, Cap or mp4 demo editable.
- `vos-footage`: hand Remotion or HyperFrames a clean clip of the product.
- `vos-authoring`: write a vos program, including a film of words.
- `vos-create`: write programs in the style of a vos.so folder of yours.
- `vos-remix`: change a public program and push it as your own version.
- `vos-port`: port a Remotion or HyperFrames video into vos.
- `vos-image`: draw a poster, a print or an illustration as code.

## Before you start

The plugin holds text only: no hooks, no scripts, no servers. The skills do
not install anything. Run this yourself, once, in the project:

```bash
npm install --save-dev --save-exact @vosjs/cli@0.138.2
```

Recording and rendering also need Google Chrome or a Chromium. Some checks
use ffmpeg when it is there.

Then ask Claude: "Record a demo video of this app with the product-video skill."

## What runs, and what leaves your machine

- Claude runs the `vos` command you installed. It opens a browser on the
  address you ask for, and writes the recording, the cut and the rendered
  file into your project.
- A recording stays on your machine. It is uploaded only when you ask for a
  hosted link: `vos push` then sends it to your own vos.so account, or to a
  claim link that lasts 72 hours when you have no account.
- Hosted work is private until you share or publish it yourself on vos.so. It
  stays until you delete it.
- A page being rendered loads its modules from esm.sh or cdn.jsdelivr.net,
  and a file a program names from where the program says, such as
  assets.vos.so or dl.polyhaven.org.
- The `vos` command sends no telemetry. When you are signed in it uses the
  key `vos login` saved for vos.so, or `VOS_API_KEY` when you set one, and
  the skills say never to print it.
- For a product behind a login, the skills ask for a session of a test
  account and never for a password.

Privacy policy: https://vos.so/privacy

## The whole plugin

The version in the project's own marketplace adds a setup command, two
reminders for a repository that holds a demo, and a skill that composes a
score. Install that one or this one, not both, or Claude sees the same skills
twice:

```text
/plugin marketplace add vosjs/skills
/plugin install vos-skills@vos-skills
```

The source is at https://github.com/vosjs/skills and is MIT licensed. Report a
problem at https://github.com/vosjs/skills/issues
