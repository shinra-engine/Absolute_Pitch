import { oklabToOklch, xyzToOklab } from './oklab';
import { frequencyToWavelengthNm, wavelengthToXyz } from './spectrum';
import type { ColorSource, PitchColor, Xyz } from '../../types/color';

export const A4_HZ = 440;

/** Sound → light: multiply by 2^39, i.e. raise the pitch by 39 octaves. */
export const LIGHT_OCTAVES = 39;

/** Semitones from A4 to Gb5, the note whose light (736.9 nm) is the red end of the wheel. */
export const ANCHOR_SEMITONES = 9;

/** Violet end of the visible spectrum; above this frequency the wheel closes through purples. */
export const VIOLET_END_NM = 380;

export const NOTE_NAMES = [
	'A',
	'Bb',
	'B',
	'C',
	'Db',
	'D',
	'Eb',
	'E',
	'F',
	'Gb',
	'G',
	'Ab'
] as const;

/** Colour names and their wavelength bands in nm (common textbook table). */
export const COLOR_BANDS = [
	{ name: '紫 violet', min: 380, max: 450 },
	{ name: '藍 blue', min: 450, max: 495 },
	{ name: '綠 green', min: 495, max: 570 },
	{ name: '黃 yellow', min: 570, max: 590 },
	{ name: '橙 orange', min: 590, max: 620 },
	{ name: '紅 red', min: 620, max: 750 }
] as const;

/** f = 440 · 2^(n/12), n = semitones from A4. */
export function noteFrequencyHz(semitonesFromA4: number): number {
	return A4_HZ * 2 ** (semitonesFromA4 / 12);
}

/** f_light = f_sound · 2^39 */
export function soundToLightHz(soundHz: number): number {
	return soundHz * 2 ** LIGHT_OCTAVES;
}

export function colorBand(nm: number): string {
	return (
		COLOR_BANDS.find((b) => nm >= b.min && nm < b.max)?.name ?? (nm < 380 ? '紫外 UV' : '紅外 IR')
	);
}

/** Scale XYZ so X + Y + Z = 1 (keeps only the chromaticity). */
function chromaticity([x, y, z]: Xyz): Xyz {
	const s = x + y + z;
	return [x / s, y / s, z / s];
}

/** Wavelength of the red end of the wheel, for a shift in semitones (0 = Gb5 → 736.9 nm). */
export function anchorWavelengthNm(shiftSemitones = 0): number {
	const nm = frequencyToWavelengthNm(
		soundToLightHz(noteFrequencyHz(ANCHOR_SEMITONES + shiftSemitones))
	);
	if (nm <= VIOLET_END_NM || nm > 2 * VIOLET_END_NM) {
		throw new RangeError(
			`anchor ${nm.toFixed(1)} nm must be in (${VIOLET_END_NM}, ${2 * VIOLET_END_NM}] nm`
		);
	}
	return nm;
}

/**
 * Colour of an octave phase p ∈ [0, 1): p = 0 is the anchor (red end).
 *   λ = λ_anchor / 2^p while λ ≥ 380 nm  → pure spectral colour
 *   beyond that → line of purples: chromaticity mix from 380 nm (t = 0) back to λ_anchor (t = 1)
 * p and p + 1 give the same colour, so every octave of a note shares one hue.
 */
export function phaseColor(
	phase: number,
	shiftSemitones = 0
): { xyz: Xyz; source: ColorSource; wavelengthNm: number } {
	const p = ((phase % 1) + 1) % 1;
	const anchorNm = anchorWavelengthNm(shiftSemitones);
	const wavelengthNm = anchorNm / 2 ** p;
	if (wavelengthNm >= VIOLET_END_NM) {
		return { xyz: wavelengthToXyz(wavelengthNm), source: 'spectral', wavelengthNm };
	}
	const pViolet = Math.log2(anchorNm / VIOLET_END_NM);
	const t = (p - pViolet) / (1 - pViolet);
	const v = chromaticity(wavelengthToXyz(VIOLET_END_NM));
	const r = chromaticity(wavelengthToXyz(anchorNm));
	const xyz: Xyz = [v[0] + (r[0] - v[0]) * t, v[1] + (r[1] - v[1]) * t, v[2] + (r[2] - v[2]) * t];
	return { xyz, source: 'purple', wavelengthNm };
}

/** Original data: the pure spectral colour of the raw wavelength, no octave wrap. */
export function rawPitchColor(semitonesFromA4: number): PitchColor {
	const soundHz = noteFrequencyHz(semitonesFromA4);
	const lightHz = soundToLightHz(soundHz);
	const wavelengthNm = frequencyToWavelengthNm(lightHz);
	const [, , hue] = oklabToOklch(xyzToOklab(wavelengthToXyz(wavelengthNm)));
	return {
		note: noteName(semitonesFromA4),
		semitonesFromA4,
		soundHz,
		lightHz,
		wavelengthNm,
		band: colorBand(wavelengthNm),
		source: 'spectral',
		hue
	};
}

export function noteName(semitonesFromA4: number): string {
	const name = NOTE_NAMES[((semitonesFromA4 % 12) + 12) % 12];
	return `${name}${4 + Math.floor((semitonesFromA4 + 9) / 12)}`;
}

/** Octave-wrapped colour after a light shift (semitones, may be fractional). */
export function pitchColor(semitonesFromA4: number, shiftSemitones = 0): PitchColor {
	const soundHz = noteFrequencyHz(semitonesFromA4);
	const lightHz = soundToLightHz(soundHz);
	const wavelengthNm = frequencyToWavelengthNm(lightHz);
	// Phase from semitones (exact), not from log2 of frequencies (rounding).
	const phase = (semitonesFromA4 - ANCHOR_SEMITONES - shiftSemitones) / 12;
	const { xyz, source } = phaseColor(phase, shiftSemitones);
	const [, , hue] = oklabToOklch(xyzToOklab(xyz));
	return {
		note: noteName(semitonesFromA4),
		semitonesFromA4,
		soundHz,
		lightHz,
		wavelengthNm,
		band: colorBand(wavelengthNm),
		source,
		hue
	};
}

/** Gb5 (n = 9) up to Gb6 (n = 21), original data (no wrap). */
export function rawVisibleOctave(): PitchColor[] {
	return Array.from({ length: 13 }, (_, i) => rawPitchColor(9 + i));
}

/** Gb5 (n = 9) up to Gb6 (n = 21) after a light shift: Gb6 = Gb5. */
export function visibleOctave(shiftSemitones = 0): PitchColor[] {
	return Array.from({ length: 13 }, (_, i) => pitchColor(9 + i, shiftSemitones));
}
