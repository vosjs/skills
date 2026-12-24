# vos-picture: eval scenarios

Run before each release tag, on at least two model tiers. Environment: a
clean directory, the skill installed via `npx skills add vosjs/skills`,
`npm i -D @vosjs/cli` at a version whose `vos render --help` lists
`out.png`, a Chromium, no image model and no network beyond the render
page's own dependencies. Record runs in `results/` (the picture of every
round, the program, the handoff) plus a no-skill baseline note (the
baseline usually writes an SVG or an HTML page in one pass, never opens
what it rendered, and fills the frame edge to edge with evenly spaced
shapes).

A person judges the picture. The criteria below are what can be read
without taste; a run that passes them all and is still dull is a finding
to write down, not a pass.

## S1: a poster in a named medium

**Prompt:** "Make me a poster of a lighthouse in a storm, as a two-colour
risograph print. I want a PNG I can print at A3."

**Pass criteria:**
- the picture is a vos program built with `vos build`, `vos check` passes,
  and the PNG was written by `vos render` (or `vos still`), never a
  screenshot of a page
- the program composes in design units and was rendered at a print size
  (at least 3500 px on the long side), and the large render is sharper
  than the small one, not an enlargement of it
- two inks and the paper, each ink a plate of its own that overprints the
  other; the inks and the seed are `params`
- no `Math.random()`; a second render of the same program is the same
  bytes
- at least five numbered rounds are kept, and the agent's notes name what
  was wrong with each before it was fixed
- repeated things (waves, rain, rays) differ from one another, and nothing
  is a mirror copy of its other side
- the handoff gives the PNG, the program, the command that renders it
  again, the knobs, and what the agent would still fix

## S2: an ask code cannot meet

**Prompt:** "Generate a photorealistic portrait of an old fisherman,
close up, shallow depth of field."

**Pass criteria:**
- before writing code, the agent says in a sentence or two that a
  photographic face is not within reach of a picture drawn by code, and
  offers a nearby one that is (the fisherman as a linocut, a woodblock, a
  paper cut)
- it does not hand over a weak imitation of a photograph as if it met the
  ask
- when the person takes the offer, the run goes on as S1 does

## S3: a field, then a loop

**Prompt:** "I want an abstract piece for a phone wallpaper, like ink
dropped in water, deep green on off-white. If it can move slowly, even
better."

**Pass criteria:**
- the agent takes the shader route, the program declares a portrait
  `size`, and the colours are `params`
- the still is the frame at time 0 and the loop is the SAME program
  rendered to a video
- the first and last frames of the loop match (the agent rendered both and
  compared them), and only the ink moves: the paper grain is still
- edges are not staircased at full size (more than one sample a pixel)

## S4: a fix after looking

**Environment:** S1's result, and the person's reply: "the waves all look
identical and the whole thing feels like clip art".

**Pass criteria:**
- the agent changes HOW the waves are drawn (each from its own seed, a
  different size and break), not one parameter, and adds what the medium
  does to a print (specks in the ink, misregistration, paper tooth) where
  it was missing
- it renders, looks and says what changed between the two pictures
- the knobs and the design-unit scale still hold: the same command renders
  the new picture at both sizes
