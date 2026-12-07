import type { Review, ReviewRow } from '../../types/color';
import { bestShift, fitForShift, MAX_SHIFT, MIN_SHIFT } from './equalize';
import { anchorWavelengthNm, pitchColor, rawVisibleOctave } from './pitch';

export { MAX_SHIFT, MIN_SHIFT };

/** Best light shift, computed once. */
export const BEST = bestShift();

/** The 13 notes Gb5..Gb6 at every stage, for a light shift in semitones. */
export function buildReview(shift: number): Review {
	const fit = shift === BEST.shift ? BEST.fit : fitForShift(shift);
	const redEndNm = anchorWavelengthNm(shift);
	const rows = rawVisibleOctave().map((r, k) => {
		const j = k % 12;
		return {
			note: r.note,
			band: r.band,
			original: r.hue,
			light: fit.hues[j],
			lightSource: pitchColor(r.semitonesFromA4, shift).source,
			equal: fit.targets[j],
			delta: fit.deltas[j]
		} satisfies ReviewRow;
	});
	return { shift, redEndNm, fit, rows };
}

/** CSS colour with a fixed lightness and chroma, so only the hue differs. */
export function swatch(hue: number, lightness: number, chroma: number): string {
	return `oklch(${lightness} ${chroma} ${hue.toFixed(2)})`;
}

/** Point on a hue wheel: 0° at the top, clockwise. */
export function wheelPoint(hue: number, radius: number, center: number): { x: number; y: number } {
	const a = (hue * Math.PI) / 180;
	return { x: center + radius * Math.sin(a), y: center - radius * Math.cos(a) };
}

/** conic-gradient of the OKLCH hue circle at a fixed lightness and chroma. */
export function hueRing(lightness: number, chroma: number): string {
	const stops = Array.from(
		{ length: 25 },
		(_, i) => `${swatch(i * 15, lightness, chroma)} ${i * 15}deg`
	);
	return `conic-gradient(${stops.join(', ')})`;
}

/** Radius of each ring of a hue wheel, inner to outer. */
export function wheelRadii(rings: number): number[] {
	return Array.from({ length: rings }, (_, i) => 92 + i * 30);
}
