// Groups IR events into measures of coloured chips for the score page.

import type { Pitch, Score } from './scores';

export interface Chip {
	kind: 'note' | 'chord' | 'rest';
	pitches: Pitch[];
	/** Length as a fraction of a whole note. */
	length: number;
	tie: boolean;
	start: number;
	end: number;
}

export interface Measure {
	chips: Chip[];
	/** ABC text of the bar line that closes it, if any. */
	bar: string | null;
}

const BAR_TEXT = {
	single: '|',
	double: '||',
	end: '|]',
	start: '[|',
	repeatStart: '|:',
	repeatEnd: ':|',
	repeatBoth: '::'
} as const;

export function pitchName(p: Pitch): string {
	const acc = p.alter > 0 ? '♯'.repeat(p.alter) : '♭'.repeat(-p.alter);
	return `${p.step}${acc}${p.octave}`;
}

export function measures(score: Score): Measure[] {
	const out: Measure[] = [];
	let chips: Chip[] = [];
	for (const e of score.events) {
		if (e.kind === 'bar') {
			out.push({ chips, bar: BAR_TEXT[e.bar] });
			chips = [];
			continue;
		}
		const pitches = e.kind === 'note' ? [e.pitch] : e.kind === 'chord' ? e.pitches : [];
		const tie = e.kind === 'rest' ? false : e.tie;
		chips.push({
			kind: e.kind,
			pitches,
			length: e.dur.num / e.dur.den,
			tie,
			start: e.span.start,
			end: e.span.end
		});
	}
	if (chips.length) out.push({ chips, bar: null });
	return out;
}
