# Absolute Pitch

An absolute-pitch ear-training app that teaches each pitch by linking it to a
colour: every note of a score is drawn and played in its own colour.

This `main` branch is a rewrite in **Svelte** for the web. The original Unity
version is kept on the `master` branch.

## Pages

- **總譜 Score** (`/`): a full score in colour, with every part playing on its
  own instrument.
- **設定 Config** (`/config`): picks the colour combination the score uses.
  While you change it, the page shows the hue strips, the wheel and the
  distance of each note from its physical colour, for the chosen wheel
  (semitone or circle of fifths). The notes under the semitone wheel explain
  how a pitch becomes a colour: formulas, results and findings. Settings are
  saved in the browser.

## Score page

- **Input:** ABC text, with `V:` voices and `%%MIDI program` instruments, or
  **Open MIDI…** for a `.mid` file. A MIDI file is quantised to the chosen
  grid and converted to ABC, so it can be edited.
- **五線譜 Staff:** [abcjs](https://github.com/paulrosen/abcjs) engraves the
  ABC. Each drawn note is matched to its Score IR event by its position in the
  source, so noteheads take the pitch colours, sounding notes glow, and a
  cursor follows playback bar by bar.
- **色塊 Blocks:** every part is one row of coloured blocks, with each bar the
  same width in every row so the parts line up. Drums are grey.
- **Playback:** [smplr](https://github.com/danigb/smplr). Each part loads its
  General MIDI instrument from the FluidR3_GM soundfont (MIT); drums use
  smplr's TR-808 drum machine. All notes are scheduled on one AudioContext
  clock, so the parts play together.
- **Mixer:** mute, solo and volume for each part.
- Clicking a note selects its source text.

The ABC and MIDI are compiled by
[`scores`](https://github.com/shinra-engine/scores), a Rust → WebAssembly
notation compiler: text → Score IR → ABC back, plus a playback timeline in
seconds. It is installed straight from its GitHub release
(`scores-wasm.tgz`); to upgrade, change the version in the URL in
`package.json` and run `npm install`.

Instrument samples are fetched at play time from the soundfont's public hosts
(gleitz.github.io, smpldsnds.github.io), about 3 MB per instrument.

## Development

```bash
docker compose up -d --build                    # dev server: http://localhost:24133/Absolute_Pitch/
docker compose run --rm frontend npm run calc   # pitch → colour table (add -- --shift <s>)
```

Rebuild the image (`--build`) after `package.json` changes. Moving or deleting
route files needs `docker compose restart`.

CI (`.github/workflows/deploy.yml`) runs on every pull request and every `v*`
tag:

1. A gitleaks scan of the git history for secrets.
2. A `docker compose` build of the image.
3. Lint, type check and the colour calculation.
4. It copies the static site out of the container.

On a `v*` tag it then deploys the site to GitHub Pages and smoke-tests it.
