import type { Handle, WalledRange } from '../types/slider';

const snap = (x: number, step: number, lo: number) => lo + Math.round((x - lo) / step) * step;
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

/** Track position (0..1) → value on [lo, hi], snapped to step. */
export function positionToValue(pos: number, lo: number, hi: number, step: number): number {
	return clamp(snap(lo + clamp(pos, 0, 1) * (hi - lo), step, lo), lo, hi);
}

/** Value → percent along the track. */
export function valueToPercent(v: number, lo: number, hi: number): number {
	return ((v - lo) / (hi - lo)) * 100;
}

/**
 * Move one handle and keep min + step ≤ max and min ≤ value ≤ max.
 * A wall that passes the value pushes it along.
 */
export function moveHandle(
	r: WalledRange,
	handle: Handle,
	x: number,
	lo: number,
	hi: number,
	step: number
): WalledRange {
	const v = clamp(snap(x, step, lo), lo, hi);
	if (handle === 'min') {
		const min = Math.min(v, r.max - step);
		return { min, max: r.max, value: Math.max(r.value, min) };
	}
	if (handle === 'max') {
		const max = Math.max(v, r.min + step);
		return { min: r.min, max, value: Math.min(r.value, max) };
	}
	return { ...r, value: clamp(v, r.min, r.max) };
}
