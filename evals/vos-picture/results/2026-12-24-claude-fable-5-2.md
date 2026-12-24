# 2026-12-24 · claude-fable-5-2

Fresh `claude -p` session in a clean directory holding only this skill and
vos-authoring, engine verbs from a local build of the CLI candidate that
writes pictures. No image model, no reference picture.

- **S1 PASS**: a lighthouse in a storm as a two-colour risograph, asked
  for as a PNG to print at A3. The picture is a vos program built with
  `vos build` (`vos check` ok, 0 warnings), composed on a 1200 x 1698
  sheet and rendered at 3508 x 4961. Two inks and the paper, a plate per
  ink with halftone screens for the tints, the darks made by overprint,
  the second plate out of register, a bare paper margin. Five knobs
  (`paper`, `ink`, `accent`, `seed`, `storm`), no `Math.random()`. Five
  numbered rounds kept, with crops read at full print size. The handoff
  gave the PNG, the program, the render command, the knobs and three
  things it would still fix (the base of the splash, flat cloud
  undersides, a rock with too little light on it), each of which is
  visible in the picture.
- One thing the skill did not tell it and it worked out alone: what pixel
  size a paper size is. Added to the skill under sizes.

S2, S3 and S4 not yet run. Second model tier owed.
