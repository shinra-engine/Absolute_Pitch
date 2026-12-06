import type { Xyz } from '../../types/color';
import { CIE1931, CIE1931_START_NM, CIE1931_STEP_NM } from './cie1931';

/** Speed of light in vacuum, m/s (exact by definition). */
export const SPEED_OF_LIGHT = 299_792_458;

/** λ = c / f, returned in nanometres. */
export function frequencyToWavelengthNm(frequencyHz: number): number {
	return (SPEED_OF_LIGHT / frequencyHz) * 1e9;
}

/** CIE 1931 XYZ of a single wavelength (linear interpolation of the 1 nm table). */
export function wavelengthToXyz(nm: number): Xyz {
	const pos = (nm - CIE1931_START_NM) / CIE1931_STEP_NM;
	if (pos < 0 || pos > CIE1931.length - 1) {
		throw new RangeError(`${nm} nm is outside the CIE 1931 table (360–830 nm)`);
	}
	const i = Math.min(Math.floor(pos), CIE1931.length - 2);
	const t = pos - i;
	const a = CIE1931[i];
	const b = CIE1931[i + 1];
	return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}
