// Lays out the harmony the scores compiler parsed (chord symbols, polychords,
// Roman numerals) as runs of text for the staff. The spelling is read from the
// IR, not from the text written in the ABC: `C-7`, `Cmin7` and `Cmi7` arrive
// as one ChordName, `V65` and `V6/5` as one RomanNumeral.

import type { ChordName, Harmony, NoteName, Pitch, RomanNumeral, Tone } from './scores';

/** One piece of a laid-out symbol. `pitch` marks a root or bass, coloured by pitch. */
export interface Run {
	text: string;
	/** body: normal size; sup: raised, small; stack: small figures one over another. */
	role: 'body' | 'sup' | 'stack';
	pitch?: Pitch;
}

const sign = (alter: number) => (alter > 0 ? '♯' : '♭').repeat(Math.abs(alter));
const pitchOf = (n: NoteName): Pitch => ({ step: n.step, alter: n.alter, octave: 4 });
const note = (n: NoteName): Run => ({
	text: n.step + sign(n.alter),
	role: 'body',
	pitch: pitchOf(n)
});
const tone = (t: Tone) => sign(t.alter) + t.degree;

/** `Cm7♭5/G♭`: root and quality in full size, the rest raised, the bass after a slash. */
export function chordRuns(c: ChordName): Run[] {
	const runs: Run[] = [note(c.root)];
	const n = String(c.extension ?? 7);
	let body = '';
	let sup = '';
	switch (c.triad) {
		case 'minor':
			body = 'm';
			if (c.seventh === 'major') sup += 'maj' + n;
			break;
		case 'diminished':
			if (c.seventh === 'minor') sup += 'ø' + n;
			else body = '°';
			if (c.seventh === 'diminished') sup += n;
			break;
		case 'augmented':
			body = '+';
			break;
		case 'power':
			sup += '5';
			break;
	}
	const sixNine = c.sixth && c.added.some((t) => t.degree === 9 && t.alter === 0);
	if (c.sixth) sup += sixNine ? '6/9' : '6';
	if (c.seventh && c.triad !== 'diminished' && !(c.triad === 'minor' && c.seventh === 'major'))
		sup += (c.seventh === 'major' ? 'maj' : '') + n;
	if (c.triad === 'sus2' || c.triad === 'sus4') sup += c.triad;
	sup += c.alterations.map(tone).join('');
	sup += c.added
		.filter((t) => !(sixNine && t.degree === 9 && t.alter === 0))
		.map((t) => 'add' + tone(t))
		.join('');
	sup += c.omitted.map((d) => 'no' + d).join('');
	if (c.altered) sup += 'alt';

	if (body) runs.push({ text: body, role: 'body' });
	if (sup) runs.push({ text: sup, role: 'sup' });
	if (c.bass) runs.push({ text: '/', role: 'body' }, note(c.bass));
	return runs;
}

const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const SPECIAL = { neapolitan: 'N', italian: 'It', french: 'Fr', german: 'Ger' } as const;
const QUALITY = {
	diminished: '°',
	halfDiminished: 'ø',
	augmented: '+',
	majorSeventh: 'M'
} as const;

/** Figured-bass figures for a seventh or triad in an inversion. */
function figures(seventh: boolean, inversion: number): string {
	if (seventh) return ['7', '65', '43', '42'][Math.min(inversion, 3)];
	return ['', '6', '64'][Math.min(inversion, 2)] ?? '';
}

/** `viiø65`: the numeral in its case, the quality raised, two figures stacked. */
function numeralRuns(r: RomanNumeral): Run[] {
	const name = r.special
		? SPECIAL[r.special]
		: r.upper
			? NUMERALS[r.degree - 1]
			: NUMERALS[r.degree - 1].toLowerCase();
	const runs: Run[] = [{ text: sign(r.alter) + name, role: 'body', pitch: pitchOf(r.root) }];
	const fig = figures(r.seventh, r.inversion);
	const quality = r.quality ? QUALITY[r.quality] : '';
	if (fig.length > 1) {
		if (quality) runs.push({ text: quality, role: 'sup' });
		runs.push({ text: fig, role: 'stack' });
	} else if (quality || fig) runs.push({ text: quality + fig, role: 'sup' });
	return runs;
}

/** The lines to draw for one mark (two for a polychord), or null to leave plain text alone. */
export function harmonyLines(h: Harmony): Run[][] | null {
	switch (h.kind) {
		case 'chord':
			return [chordRuns(h.chord)];
		case 'poly':
			return [chordRuns(h.upper), chordRuns(h.lower)];
		case 'roman':
			return [
				h.numerals.flatMap((n, i) =>
					i ? [{ text: '/', role: 'body' } as Run, ...numeralRuns(n)] : numeralRuns(n)
				)
			];
		default:
			return null;
	}
}
