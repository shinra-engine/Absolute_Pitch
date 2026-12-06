// Shared color types.

export type Oklab = readonly [number, number, number];

export type Oklch = readonly [number, number, number];

export type Xyz = readonly [number, number, number];

export type ColorSource = 'spectral' | 'purple';

export interface PitchColor {
	note: string;
	semitonesFromA4: number;
	soundHz: number;
	lightHz: number;
	/** Raw λ = c / f_light, before wrapping into the wheel. */
	wavelengthNm: number;
	band: string;
	source: ColorSource;
	/** OKLCH hue in degrees. */
	hue: number;
}

export interface EqualHueFit {
	/** Hue of Gb on the evenly spaced wheel; note k gets θ + 30k. */
	theta: number;
	/** Hue of each note after the light shift (Gb..F). */
	hues: number[];
	/** Evenly spaced target hue of each note. */
	targets: number[];
	/** target − hue, the hue shift each note gets (degrees). */
	deltas: number[];
	/** Σ delta² (deg²). */
	loss: number;
	/** √(loss / 12) (deg). */
	rms: number;
	/** max |delta| (deg). */
	max: number;
}

export interface ReviewRow {
	note: string;
	band: string;
	/** Original data: pure spectral hue, no wrap. */
	original: number;
	/** After the light shift (Gb5 = Gb6). */
	light: number;
	lightSource: ColorSource;
	/** After the hue shift: evenly spaced wheel. */
	equal: number;
	/** equal − light (degrees). */
	delta: number;
}

export interface Review {
	shift: number;
	redEndNm: number;
	fit: EqualHueFit;
	rows: ReviewRow[];
}

export interface FifthsRow {
	name: string;
	/** Position on the circle of fifths (C = 0). */
	index: number;
	/** Fifths wheel hue: C ± 30° per fifth. */
	fifths: number;
	/** Semitone wheel hue (equal hue page). */
	equal: number;
	/** Physical hue after the light shift. */
	light: number;
	original: number;
	/** fifths − light, shortest way round (degrees). */
	delta: number;
}

export interface FifthsReview {
	rows: FifthsRow[];
	rms: number;
	max: number;
	/** Same measures for the semitone wheel, for comparison. */
	equalRms: number;
	equalMax: number;
}
