// Chord symbols and Roman numerals, parsed from the ABC text in quotes, and
// laid out as runs of text for the staff.
//
//   "Cm/G"      slash chord: a chord over a bass note
//   "B#dim/C7"  polychord (upper structure): a chord over a chord, drawn stacked
//   "_V65"      Roman numeral, figures stacked (V⁶₅); also V7, I64, viio7, iiø7,
//               bVI, V7/V (secondary), N6, It6, Fr43, Ger65
//
// Every root is reduced to a pitch class, so it can take its pitch colour.

import type { Key, Pitch, Step } from './scores';
import { pitchClass } from './color';

/** One piece of a laid-out symbol. `pc` marks a root or bass, coloured by pitch. */
export interface Run {
	text: string;
	/** body: normal size; sup: raised, small; stack: small figures one over another. */
	role: 'body' | 'sup' | 'stack';
	pc?: number;
}

export type ChordSymbol =
	| { kind: 'chord'; runs: Run[] }
	| { kind: 'poly'; upper: Run[]; lower: Run[] }
	| { kind: 'roman'; runs: Run[] };

const STEP_PC: Record<Step, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const PC_SPELLING: [Step, number][] = [
	['C', 0],
	['C', 1],
	['D', 0],
	['E', -1],
	['E', 0],
	['F', 0],
	['F', 1],
	['G', 0],
	['A', -1],
	['A', 0],
	['B', -1],
	['B', 0]
];

/** A pitch with this pitch class, for colouring. */
export function pcPitch(pc: number): Pitch {
	const [step, alter] = PC_SPELLING[((pc % 12) + 12) % 12];
	return { step, alter, octave: 4 };
}

const mod12 = (n: number) => ((n % 12) + 12) % 12;
const pretty = (s: string) => s.replace(/#/g, '♯').replace(/b(?=\d)/g, '♭');
const accidental = (s: string) => (s === '#' || s === '♯' ? 1 : s === 'b' || s === '♭' ? -1 : 0);
const accText = (s: string) => ['♭', '', '♯'][accidental(s) + 1];

const NOTE = /^([A-G])([#b♯♭]?)/;
const MODE = /^(maj|ma|min|mi|m|dim|aug|sus|M|°|o|ø|\+|-)/;

/** A letter-name chord, e.g. `C#m7b5`: root, quality in full size, extensions raised. */
function letterChord(text: string): Run[] | null {
	const m = NOTE.exec(text);
	if (!m) return null;
	const runs: Run[] = [
		{
			text: m[1] + accText(m[2]),
			role: 'body',
			pc: mod12(STEP_PC[m[1] as Step] + accidental(m[2]))
		}
	];
	let rest = text.slice(m[0].length);
	const mode = MODE.exec(rest);
	if (mode) {
		runs.push({ text: mode[1] === 'o' ? '°' : mode[1], role: 'body' });
		rest = rest.slice(mode[1].length);
	}
	if (rest) runs.push({ text: pretty(rest), role: 'sup' });
	return runs;
}

/** A bass note after a slash: a letter, with an optional accidental, and nothing else. */
function bassNote(text: string): Run | null {
	const m = /^([A-G])([#b♯♭]?)$/.exec(text);
	if (!m) return null;
	return {
		text: m[1] + accText(m[2]),
		role: 'body',
		pc: mod12(STEP_PC[m[1] as Step] + accidental(m[2]))
	};
}

// Only the scale degree, read case-blind: the quality is what is written.
// Diatonic triads, major: I ii iii IV V vi vii°; minor: i ii° III iv V VI vii°
// (VII, the subtonic, when written in capitals). So write `vii°7` or `viio7`,
// `viiø7`, `ii°6`, `III+`.
const DEGREES = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const MINOR = [0, 2, 3, 5, 7, 8, 10];
const ROMAN = /^([#b♯♭]?)(VII|VI|IV|V|III|II|I|vii|vi|iv|v|iii|ii|i|N|It|Fr|Ger)(°|o|ø|\+)?(\d*)$/;

interface Numeral {
	acc: string;
	name: string;
	quality: string;
	/** Semitones above the tonic of the key it is in. */
	offset: number;
}

function numeral(text: string, minor: boolean): (Numeral & { figures: string }) | null {
	const m = ROMAN.exec(text);
	if (!m) return null;
	const [, acc, name, quality = '', figures] = m;
	let offset: number;
	if (name === 'N') offset = 1;
	else if (name === 'It' || name === 'Fr' || name === 'Ger') offset = 8;
	else {
		const degree = DEGREES.indexOf(name.toUpperCase());
		offset = (minor ? MINOR : MAJOR)[degree];
		// In minor the leading-tone chord (vii°) and the dominant use the raised 7th.
		if (minor && degree === 6 && name === name.toLowerCase()) offset = 11;
	}
	return {
		acc,
		name,
		quality: quality === 'o' ? '°' : quality,
		offset: mod12(offset + accidental(acc)),
		figures
	};
}

/** `65` → stacked 6 over 5; `7`, `9`, `11`, `13` and other single figures → raised. */
function figureRuns(figures: string): Run[] {
	if (!figures) return [];
	if (figures.length === 1 || ['11', '13'].includes(figures))
		return [{ text: figures, role: 'sup' }];
	return [{ text: figures, role: 'stack' }];
}

/** `V7/V`, `viio7/ii`: each `/` names the key the chord before it belongs to. */
function roman(text: string, key: Key): Run[] | null {
	const parts = text.split('/');
	const minorKey = key.mode === 'minor' || key.mode === 'aeolian';
	const tonic = pitchClass({ step: key.tonic, alter: key.alter, octave: 4 });
	// Read right to left: each target is a key on the scale of the one after it.
	const nums: Numeral[] = [];
	const figs: string[] = [];
	let base = tonic;
	let minor = minorKey;
	const tonics: number[] = [];
	for (let i = parts.length - 1; i >= 0; i--) {
		const n = numeral(parts[i], minor);
		if (!n) return null;
		nums[i] = n;
		figs[i] = n.figures;
		tonics[i] = mod12(base + n.offset);
		base = tonics[i];
		minor = n.name === n.name.toLowerCase() && n.name !== 'N';
	}
	const runs: Run[] = [];
	nums.forEach((n, i) => {
		if (i > 0) runs.push({ text: '/', role: 'body' });
		runs.push({ text: accText(n.acc) + n.name, role: 'body', pc: tonics[i] });
		if (n.quality) runs.push({ text: n.quality, role: 'sup' });
		runs.push(...figureRuns(figs[i]));
	});
	return runs;
}

/** Parse the text of an ABC chord symbol or annotation; null when it is plain text. */
export function parseChordSymbol(text: string, key: Key): ChordSymbol | null {
	const t = text.trim();
	if (!t) return null;
	const r = roman(t, key);
	if (r) return { kind: 'roman', runs: r };

	const slash = t.indexOf('/');
	if (slash < 0) {
		const runs = letterChord(t);
		return runs ? { kind: 'chord', runs } : null;
	}
	const upper = letterChord(t.slice(0, slash));
	if (!upper) return null;
	const below = t.slice(slash + 1);
	const bass = bassNote(below);
	if (bass) return { kind: 'chord', runs: [...upper, { text: '/', role: 'body' }, bass] };
	const lower = letterChord(below);
	return lower ? { kind: 'poly', upper, lower } : null;
}
