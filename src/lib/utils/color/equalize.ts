import type { EqualHueFit } from '../../types/color';
import { anchorWavelengthNm, pitchColor } from './pitch';

const GB5_NM = anchorWavelengthNm(0);

/** The 12 notes Gb..F of the wheel, as semitones from A4. */
const WHEEL = Array.from({ length: 12 }, (_, k) => 9 + k);
const STEP = 360 / 12;

const mod360 = (x: number) => ((x % 360) + 360) % 360;

/**
 * Fit an evenly spaced wheel (30° apart, same order) to 12 hues with the least Σ (target − hue)².
 * Unwrap u_k = u_{k−1} + ((h_k − h_{k−1}) mod 360), then r_k = u_k − 30k;
 * the loss Σ (θ − r_k)² is smallest at θ = mean(r_k).
 */
export function fitEqualHues(hues: number[]): EqualHueFit {
	const u = [hues[0]];
	for (let k = 1; k < hues.length; k++) u.push(u[k - 1] + mod360(hues[k] - hues[k - 1]));
	const r = u.map((x, k) => x - STEP * k);
	const theta = r.reduce((a, b) => a + b, 0) / r.length;
	const deltas = r.map((rk) => theta - rk);
	const loss = deltas.reduce((a, d) => a + d * d, 0);
	return {
		theta: mod360(theta),
		hues,
		targets: u.map((_, k) => mod360(theta + STEP * k)),
		deltas,
		loss,
		rms: Math.sqrt(loss / deltas.length),
		max: Math.max(...deltas.map(Math.abs))
	};
}

export function fitForShift(shiftSemitones: number): EqualHueFit {
	return fitEqualHues(WHEEL.map((n) => pitchColor(n, shiftSemitones).hue));
}

/**
 * Light shift (semitones, fractional) with the smallest equal-hue loss.
 * Coarse grid over [min, max] (red end 760 → 620 nm), then golden-section refinement around the best point.
 */
/** Largest useful shift: the red end must stay red (≥ 620 nm). Gb5 is 736.9 nm. */
export const MAX_SHIFT = 12 * Math.log2(GB5_NM / 620);
/** Smallest shift: the red end must stay ≤ 760 nm so the octave reaches violet. */
export const MIN_SHIFT = 12 * Math.log2(GB5_NM / 760) + 1e-9;

export function bestShift(
	min = MIN_SHIFT,
	max = MAX_SHIFT,
	step = 0.01
): { shift: number; fit: EqualHueFit } {
	let best = min;
	let bestLoss = Infinity;
	for (let s = min; s <= max + 1e-9; s += step) {
		const l = fitForShift(s).loss;
		if (l < bestLoss) [best, bestLoss] = [s, l];
	}
	let a = Math.max(min, best - step);
	let b = Math.min(max, best + step);
	const g = (Math.sqrt(5) - 1) / 2;
	for (let i = 0; i < 60; i++) {
		const c = b - g * (b - a);
		const d = a + g * (b - a);
		if (fitForShift(c).loss < fitForShift(d).loss) b = d;
		else a = c;
	}
	const shift = (a + b) / 2;
	return { shift, fit: fitForShift(shift) };
}

/** Final hue of any note: evenly spaced wheel at the best light shift. Gb5 = Gb6. */
export function equalHue(semitonesFromA4: number, fit: EqualHueFit = bestShift().fit): number {
	const k = (((semitonesFromA4 - 9) % 12) + 12) % 12;
	return fit.targets[k];
}
