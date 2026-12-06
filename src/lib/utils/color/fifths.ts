import type { FifthsReview, FifthsRow, Review, ReviewRow } from '../../types/color';

/** Circle of fifths, starting at C. */
export const FIFTHS = ['C', 'G', 'D', 'A', 'E', 'B', 'Gb', 'Db', 'Ab', 'Eb', 'Bb', 'F'] as const;

/** Chromatic order starting at C, to see how neighbouring semitones look. */
export const CHROMATIC = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'] as const;

const mod360 = (x: number) => ((x % 360) + 360) % 360;
/** Signed shortest angle a − b, in (−180, 180]. */
export const hueDiff = (a: number, b: number) => 180 - mod360(180 - (a - b));

/** dir = +1: C, G, D … go +30° each; dir = −1: −30° each. */
export function buildFifths(review: Review, cHue: number, dir: 1 | -1 = 1): FifthsReview {
	const byName = new Map<string, ReviewRow>(
		review.rows.slice(0, 12).map((r) => [r.note.replace(/\d+$/, ''), r])
	);
	const rows: FifthsRow[] = FIFTHS.map((name, index) => {
		const r = byName.get(name)!;
		const fifths = mod360(cHue + dir * 30 * index);
		return {
			name,
			index,
			fifths,
			equal: r.equal,
			light: r.light,
			original: r.original,
			delta: hueDiff(fifths, r.light)
		};
	});
	const stats = (ds: number[]) => ({
		rms: Math.sqrt(ds.reduce((a, d) => a + d * d, 0) / ds.length),
		max: Math.max(...ds.map(Math.abs))
	});
	const f = stats(rows.map((r) => r.delta));
	const e = stats(rows.map((r) => hueDiff(r.equal, r.light)));
	return { rows, rms: f.rms, max: f.max, equalRms: e.rms, equalMax: e.max };
}
