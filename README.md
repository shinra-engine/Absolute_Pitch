# Absolute Pitch

An absolute-pitch ear-training app that teaches each pitch by linking it to a colour.

This `main` branch is a fresh rewrite built with **Svelte** for the web.
The original Unity version is kept on the `master` branch.

## Pitch → colour

Raise a note by 39 octaves and its frequency becomes visible light. The octave from **Gb5** to **Gb6** lands on 406.8–813.6 THz, which is roughly the visible spectrum.

### Formulas

**Original data** (pure light, no wrap):

| Step               | Formula                                                                                              |
| ------------------ | ---------------------------------------------------------------------------------------------------- |
| 1. Note frequency  | `f = 440 · 2^(n/12)`, where n is the number of semitones from A4                                     |
| 2. Sound → light   | `f_light = f · 2^39`                                                                                 |
| 3. Wavelength      | `λ = c / f_light`, where c = 299 792 458 m/s                                                         |
| 4. Spectral colour | `X, Y, Z = x̄(λ), ȳ(λ), z̄(λ)` from the CIE 1931 2° observer table (1 nm steps, linearly interpolated) |
| 5. XYZ → OKLab     | `LMS = M1 · XYZ`, then `L, a, b = M2 · ∛LMS` (Ottosson 2020)                                         |
| 6. OKLCH hue       | `h = atan2(b, a)`, in degrees                                                                        |

**Shift 1: the light shift** closes the octave, so that Gb5 = Gb6:

| Step                    | Formula                                                                                                                                              |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Red end                 | `λ_red = c / (440 · 2^((9 + s)/12) · 2^39)`, where s is the light shift in semitones (fractional is allowed)                                         |
| Octave phase            | `p = ((n − 9 − s) / 12) mod 1`, where p = 0 is the red end                                                                                           |
| Spectral (λ_p ≥ 380 nm) | `λ_p = λ_red / 2^p`, then the colour of λ_p (steps 4–6)                                                                                              |
| Purple (λ_p < 380 nm)   | `t = (p − p_v) / (1 − p_v)`, where `p_v = log2(λ_red / 380)`; then `XYZ = (1 − t) · xyz(380) + t · xyz(λ_red)`, with xyz normalised so x + y + z = 1 |

Pure light runs from the red end down to 380 nm (violet). The rest of the octave goes back to red along the line of purples. So p and p + 1 give the same colour: **every octave of a note gets the same hue**. Notes below the red end (lower in frequency) wrap into the purples. The search keeps 620 nm ≤ λ_red ≤ 760 nm (−0.53 ≤ s ≤ 2.99), so that the red end is still red and the octave still reaches violet.

**Shift 2: the hue shift** spaces the 12 notes evenly around the wheel, keeping their order, with the smallest total change:

| Step   | Formula                                                                           |
| ------ | --------------------------------------------------------------------------------- |
| Unwrap | `u_0 = h_0`, `u_k = u_(k−1) + ((h_k − h_(k−1)) mod 360)`, for k = 0 (Gb) … 11 (F) |
| Target | `H_k = θ + 30k`                                                                   |
| Loss   | `L(s, θ) = Σ_k (H_k − u_k)²`                                                      |
| Best θ | `θ = mean(u_k − 30k)`, the closed-form minimum for a given s                      |
| Best s | `s* = argmin_s L(s, θ(s))`: a 0.01-semitone grid, then golden-section refinement  |

- **The hue does not depend on brightness.** Scaling XYZ by k scales L, a and b by ∛k, so `atan2(b, a)` stays the same. The hue is calculated straight from XYZ, so spectral colours outside the sRGB gamut still get an exact hue.
- **Code:**
  - `src/lib/utils/color/pitch.ts`: original data and the light shift
  - `src/lib/utils/color/equalize.ts`: the hue shift and the search for the best s
  - `spectrum.ts`, `oklab.ts`, `cie1931.ts`: the colour maths and the CIE table
- **Run it:** `docker compose run --rm frontend npm run calc`. It uses vite-node. Add `-- --shift <s>` to try a fixed light shift.

### Result

#### Original data

| Note | Sound (Hz) | Light (THz) | Colour band | OKLCH hue (°) | Δhue (°) |
| ---- | ---------: | ----------: | ----------- | ------------: | -------: |
| Gb5  |    739.989 |     406.813 | 紅 red      |          20.4 |        — |
| G5   |    783.991 |     431.004 | 紅 red      |          20.4 |      0.0 |
| Ab5  |    830.609 |     456.632 | 紅 red      |          21.2 |      0.8 |
| A5   |    880.000 |     483.785 | 橙 orange   |          27.0 |      5.8 |
| Bb5  |    932.328 |     512.552 | 黃 yellow   |          70.6 |     43.7 |
| B5   |    987.767 |     543.030 | 綠 green    |         138.9 |     68.3 |
| C6   |   1046.502 |     575.321 | 綠 green    |         158.5 |     19.5 |
| Db6  |   1108.731 |     609.531 | 藍 blue     |         189.0 |     30.5 |
| D6   |   1174.659 |     645.776 | 藍 blue     |         253.2 |     64.2 |
| Eb6  |   1244.508 |     684.175 | 紫 violet   |         290.4 |     37.2 |
| E6   |   1318.510 |     724.859 | 紫 violet   |         297.0 |      6.5 |
| F6   |   1396.913 |     767.961 | 紫 violet   |         298.0 |      1.0 |
| Gb6  |   1479.978 |     813.626 | 紫外 UV     |         298.6 |      0.7 |

#### Light shift + hue shift

Light shift 1.197 semitones (119.7 cents), red end 687.7 nm. Wheel θ = 338.9°. Loss Σδ² = 6360 deg², RMS 23.0°, max |δ| 42.0°.

| Note | Original hue (°) | 1. After light shift (°) | 2. Equal hue (°) | Hue shift δ (°) |
| ---- | ---------------: | -----------------------: | ---------------: | --------------: |
| Gb5  |             20.4 |                    332.9 |            338.9 |             6.1 |
| G5   |             20.4 |                     10.8 |              8.9 |            -1.8 |
| Ab5  |             21.2 |                     21.2 |             38.9 |            17.8 |
| A5   |             27.0 |                     27.0 |             68.9 |            42.0 |
| Bb5  |             70.6 |                     70.6 |             98.9 |            28.3 |
| B5   |            138.9 |                    138.9 |            128.9 |           -10.0 |
| C6   |            158.5 |                    158.5 |            158.9 |             0.5 |
| Db6  |            189.0 |                    189.0 |            188.9 |            -0.1 |
| D6   |            253.2 |                    253.2 |            218.9 |           -34.3 |
| Eb6  |            290.4 |                    290.4 |            248.9 |           -41.5 |
| E6   |            297.0 |                    297.0 |            278.9 |           -18.0 |
| F6   |            298.0 |                    298.0 |            308.9 |            11.0 |
| Gb6  |            298.6 |                    332.9 |            338.9 |             6.1 |

#### Loss by light shift

| Light shift (semitones) | Red end (nm) | RMS δ (°) | max \|δ\| (°) |
| ----------------------: | -----------: | --------: | ------------: |
|                  -0.534 |        760.0 |      25.7 |          46.7 |
|                   0.000 |        736.9 |      25.7 |          46.7 |
|                   0.500 |        716.0 |      23.2 |          43.9 |
|                   1.000 |        695.6 |      23.2 |          43.0 |
|        1.197 **(best)** |        687.7 |      23.0 |          42.0 |
|                   1.500 |        675.8 |      23.2 |          42.5 |
|                   2.000 |        656.5 |      23.7 |          43.7 |
|                   2.500 |        637.8 |      25.1 |          45.6 |
|                   2.991 |        620.0 |      26.4 |          46.9 |

The colour band column uses this common textbook table:

| Colour    | λ (nm)  | f (THz) |
| --------- | ------- | ------- |
| 紅 red    | 620–750 | 400–484 |
| 橙 orange | 590–620 | 484–508 |
| 黃 yellow | 570–590 | 508–526 |
| 綠 green  | 495–570 | 526–606 |
| 藍 blue   | 450–495 | 606–666 |
| 紫 violet | 380–450 | 666–789 |

### What the numbers show

- **In the original data, the hue is not evenly spaced.** Each semitone is an equal step in frequency, but the hue jumps unevenly:
  - At the red end (Gb5–Ab5) and the violet end (E6–Gb6), notes barely change (about 1°).
  - Bb5→B5 (68°) and Db6→D6 (64°) jump the most.
  - Pure light alone does not close the octave (20° → 299°).
- **The best light shift is s ≈ +1.2 semitones** (red end 687.7 nm). It turns Gb into a purple (333°) and gives G its own red, which uses the empty purple range for one note.
- **The hue shift then costs RMS 23° per note.** It hardly moves G, C, Db or Gb (≤ 6°). The biggest moves are at the ends of the spectrum:
  - A and Bb move about 28–42° toward yellow, because the red–orange end is crowded.
  - D and Eb move about 34–42° back toward blue, because the violet end is crowded.
- **The loss curve is flat between s = 0.5 and 1.5** (RMS 23.0–23.2°), so any shift in that range gives nearly the same result.

## Score page (總譜)

`/score` shows a full score: every part is one row, and each measure has the
same width in every row so the parts line up. Each note is coloured by its
pitch, from the circle-of-fifths wheel or the semitone wheel; drums are grey.

- **Input:** ABC text, with `V:` voices and `%%MIDI program` instruments, or
  **Open MIDI…** for a `.mid` file. A MIDI file is quantised to the chosen
  grid and converted to ABC, so it can be edited.
- **Compiler:** [`scores`](https://github.com/shinra-engine/scores), a Rust →
  WebAssembly notation compiler, turns the text into a Score IR. It emits the
  ABC back, and a playback timeline in seconds (`schedule`).
- **Playback:** [smplr](https://github.com/danigb/smplr). Each part loads its
  General MIDI instrument from the FluidR3_GM soundfont (MIT). Drums use
  smplr's TR-808 drum machine, with General MIDI drum keys mapped to its
  sounds. All notes are scheduled on one AudioContext clock, so the parts play
  together, and the sounding notes light up.
- **Mixer:** mute, solo and volume for each part.
- Clicking a note selects its source text.

`scores` is installed straight from its GitHub release (`scores-wasm.tgz`). To
upgrade, change the version in the URL in `package.json` and run
`npm install`. Instrument samples are fetched at play time from the
soundfont's public host (gleitz.github.io, smpldsnds.github.io), about 3 MB
per instrument.

## Development

```bash
docker compose up -d                            # dev server: http://localhost:24133/Absolute_Pitch/
docker compose run --rm frontend npm run calc   # pitch → colour table
```

CI (`.github/workflows/deploy.yml`) runs on every pull request and every `v*` tag:

1. A gitleaks scan of the git history for secrets.
2. A `docker compose` build of the image.
3. Lint, type check and the colour calculation.
4. It copies the static site out of the container.

On a `v*` tag it then deploys the site to GitHub Pages and smoke-tests it.
