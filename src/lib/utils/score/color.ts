// Colour of a score pitch on the semitone wheel or the circle-of-fifths wheel.

import type { Review } from '$lib/types/color';
import type { Pitch } from './scores';

const STEP_SEMITONE: Record<Pitch['step'], number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export type Wheel = 'semitone' | 'fifths';

/** MIDI note number (C4 = 60). */
export function midi(p: Pitch): number {
	return (p.octave + 1) * 12 + STEP_SEMITONE[p.step] + p.alter;
}

/** Pitch class 0..11 (C = 0). */
export function pitchClass(p: Pitch): number {
	return ((midi(p) % 12) + 12) % 12;
}

/** Hue for a pitch: the review's even semitone wheel (rows start at Gb), or C ± 30° per fifth. */
export function pitchHue(
	p: Pitch,
	wheel: Wheel,
	review: Review,
	fifthsC: number,
	fifthsDir: 1 | -1
): number {
	const pc = pitchClass(p);
	if (wheel === 'semitone') return review.rows[(pc - 6 + 12) % 12].equal;
	const index = (pc * 7) % 12;
	return (((fifthsC + fifthsDir * 30 * index) % 360) + 360) % 360;
}
