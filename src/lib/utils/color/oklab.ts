import type { Oklab, Oklch, Xyz } from '../../types/color';

// Björn Ottosson, "A perceptual color space for image processing" (2020).
const M1 = [
	[0.8189330101, 0.3618667424, -0.1288597137],
	[0.0329845436, 0.9293118715, 0.0361456387],
	[0.0482003018, 0.2643662691, 0.633851707]
] as const;

const M2 = [
	[0.2104542553, 0.793617785, -0.0040720468],
	[1.9779984951, -2.428592205, 0.4505937099],
	[0.0259040371, 0.7827717662, -0.808675766]
] as const;

function mul(m: readonly (readonly number[])[], v: readonly number[]): [number, number, number] {
	return [
		m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2],
		m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2],
		m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2]
	];
}

/** XYZ (D65-relative, Y = 1 for white) → OKLab. */
export function xyzToOklab(xyz: Xyz): Oklab {
	const lms = mul(M1, xyz).map(Math.cbrt);
	return mul(M2, lms);
}

/** OKLab → OKLCH, hue in degrees [0, 360). */
export function oklabToOklch([L, a, b]: Oklab): Oklch {
	const h = (Math.atan2(b, a) * 180) / Math.PI;
	return [L, Math.hypot(a, b), (h + 360) % 360];
}
