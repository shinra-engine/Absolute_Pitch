import { BEST } from '$lib/utils/color/review';
import type { Wheel } from '$lib/utils/score/color';

/** OKLCH hue of pure sRGB red #ff0000. */
export const PURE_RED_HUE = 29.233885192342633;

/** Fifths go −30° each (reversed). */
export const FIFTHS_DIR_DEFAULT: 1 | -1 = -1;

/** C hue that puts A (3 fifths from C) exactly on pure red: C = red − 3 · (−30°). */
export const FIFTHS_C_DEFAULT = (PURE_RED_HUE - 3 * 30 * FIFTHS_DIR_DEFAULT + 360) % 360;

/** Viewer settings shared by every page (UI-only, nothing from a server). */
const DEFAULTS = {
	/** Light shift in semitones. */
	shift: BEST.shift,
	lightness: 0.72,
	lightMin: 0.48,
	lightMax: 0.79,
	chroma: 0.26,
	/** Hue of C on the circle-of-fifths wheel. */
	fifthsC: FIFTHS_C_DEFAULT,
	/** +1: each fifth adds 30°; −1: each fifth subtracts 30°. */
	fifthsDir: FIFTHS_DIR_DEFAULT as 1 | -1,
	/** Which wheel colours the score page. */
	scoreWheel: 'fifths' as Wheel,
	darkMode: false
};

export type View = typeof DEFAULTS;

export const view: View = $state({ ...DEFAULTS });

const KEY = 'absolute-pitch:view';

/** Restore saved settings; unknown or mistyped fields keep their defaults. */
export function loadView() {
	let saved: Record<string, unknown>;
	try {
		saved = JSON.parse(localStorage.getItem(KEY) ?? '{}');
	} catch {
		return;
	}
	const v = view as Record<string, unknown>;
	for (const k of Object.keys(DEFAULTS)) {
		if (typeof saved?.[k] === typeof v[k]) v[k] = saved[k];
	}
}

export function saveView() {
	localStorage.setItem(KEY, JSON.stringify(view));
}

export function resetView() {
	Object.assign(view, DEFAULTS);
}
