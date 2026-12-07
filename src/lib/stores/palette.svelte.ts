// Pitch -> colour, and the wheels behind it, from the settings in the view store.

import { view } from './view.svelte';
import { buildReview, hueRing, swatch } from '$lib/utils/color/review';
import { buildFifths, CHROMATIC } from '$lib/utils/color/fifths';
import { pitchHue } from '$lib/utils/score/color';
import type { Pitch, Step } from '$lib/utils/score/scores';

/** The semitone-wheel strips, one per stage of the calculation. */
export const SEMITONE_STAGES = [
	{ key: 'original', label: 'Original', hint: 'pure light, no wrap' },
	{ key: 'light', label: '1. Light shift', hint: 'octave closed, Gb5 = Gb6' },
	{ key: 'equal', label: '2. Equal hue', hint: '30° apart, least change' }
] as const;

class Palette {
	/** The semitone wheel: the 13 notes Gb5–Gb6 at every stage. */
	review = $derived(buildReview(view.shift));
	/** The circle-of-fifths wheel. */
	fifths = $derived(buildFifths(this.review, view.fifthsC, view.fifthsDir));
	/** Hue ring behind the wheels, at the chosen lightness and chroma. */
	ring = $derived(hueRing(view.lightness, view.chroma));

	semitoneSpokes = $derived(
		this.review.rows.slice(0, 12).map((r) => ({
			label: r.note.replace(/\d+$/, ''),
			hues: [r.original, r.light, r.equal]
		}))
	);
	fifthsSpokes = $derived(
		this.fifths.rows.map((r) => ({ label: r.name, hues: [r.light, r.equal, r.fifths] }))
	);
	/** Fifths rows round the circle, back to the start. */
	fifthsLoop = $derived([...this.fifths.rows, this.fifths.rows[0]]);
	/** Fifths rows in chromatic order, C to C. */
	fifthsChromatic = $derived.by(() => {
		const byName = new Map(this.fifths.rows.map((r) => [r.name, r]));
		return [...CHROMATIC, 'C'].map((n) => byName.get(n)!);
	});
	/** C's hue on the semitone wheel, to start the fifths wheel there. */
	semitoneC = $derived(this.fifths.rows[0].equal);

	/** The 12 notes as the score colours them with the current settings. */
	preview = $derived(
		CHROMATIC.map((name) => ({
			label: name,
			hue: this.hueOf({ step: name[0] as Step, alter: name.length > 1 ? -1 : 0, octave: 4 })
		}))
	);

	/** Hue of the note k fifths above C on the fifths wheel. */
	fifthHue = (k: number) => (((view.fifthsC + 30 * view.fifthsDir * k) % 360) + 360) % 360;

	hueOf = (p: Pitch) => pitchHue(p, view.scoreWheel, this.review, view.fifthsC, view.fifthsDir);

	/** The colour a pitch is drawn in, on the wheel the score uses. */
	colorOf = (p: Pitch): string => swatch(this.hueOf(p), view.lightness, view.chroma);
}

export const palette = new Palette();
