// The text of the colour notes under the semitone wheel: formula tables,
// the colour bands, and the loss at a spread of light shifts.

import { BEST, buildReview } from '$lib/utils/color/review';
import { MAX_SHIFT, MIN_SHIFT } from '$lib/utils/color/equalize';

/** Loss at a spread of light shifts, from the 760 nm to the 620 nm red end. */
export const losses = [MIN_SHIFT, 0, 0.5, 1, BEST.shift, 1.5, 2, 2.5, MAX_SHIFT].map((shift) => ({
	...buildReview(shift),
	best: shift === BEST.shift
}));

export const bands = [
	['紅 red', '620–750', '400–484'],
	['橙 orange', '590–620', '484–508'],
	['黃 yellow', '570–590', '508–526'],
	['綠 green', '495–570', '526–606'],
	['藍 blue', '450–495', '606–666'],
	['紫 violet', '380–450', '666–789']
];

export type Rows = [step: string, formula: string, note?: string][];

export const original: Rows = [
	['1. Note frequency', 'f = 440 · 2^(n/12)', 'n = semitones from A4'],
	['2. Sound → light', 'f_light = f · 2^39'],
	['3. Wavelength', 'λ = c / f_light', 'c = 299 792 458 m/s'],
	[
		'4. Spectral colour',
		'X, Y, Z = x̄(λ), ȳ(λ), z̄(λ)',
		'CIE 1931 2° observer, 1 nm steps, linearly interpolated'
	],
	['5. XYZ → OKLab', 'LMS = M1 · XYZ, then L, a, b = M2 · ∛LMS', 'Ottosson 2020'],
	['6. OKLCH hue', 'h = atan2(b, a)', 'in degrees']
];

export const lightShift: Rows = [
	[
		'Red end',
		'λ_red = c / (440 · 2^((9 + s)/12) · 2^39)',
		's = light shift in semitones (fractional is allowed)'
	],
	['Octave phase', 'p = ((n − 9 − s) / 12) mod 1', 'p = 0 is the red end'],
	['Spectral (λ_p ≥ 380 nm)', 'λ_p = λ_red / 2^p', 'then the colour of λ_p (steps 4–6)'],
	[
		'Purple (λ_p < 380 nm)',
		't = (p − p_v) / (1 − p_v), p_v = log2(λ_red / 380); XYZ = (1 − t) · xyz(380) + t · xyz(λ_red)',
		'xyz normalised so x + y + z = 1'
	]
];

export const hueShift: Rows = [
	['Unwrap', 'u_0 = h_0, u_k = u_(k−1) + ((h_k − h_(k−1)) mod 360)', 'k = 0 (Gb) … 11 (F)'],
	['Target', 'H_k = θ + 30k'],
	['Loss', 'L(s, θ) = Σ_k (H_k − u_k)²'],
	['Best θ', 'θ = mean(u_k − 30k)', 'closed-form minimum for a given s'],
	['Best s', 's* = argmin_s L(s, θ(s))', '0.01-semitone grid, then golden-section refinement']
];
