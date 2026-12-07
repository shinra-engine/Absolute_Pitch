// Lays the full score out as systems: every part/voice is a row, and each
// measure has the same width in every row so the parts line up.

import { gmName, type Score } from './scores';
import type { Pitch, Schedule } from './scores';
import { midi } from './color';
import { drumLabel } from './gm';

export interface Chip {
	kind: 'note' | 'chord' | 'rest';
	pitches: Pitch[];
	/** Length as a fraction of a whole note. */
	length: number;
	tie: boolean;
	/** Index of the event in its voice (matches ScheduledNote.event). */
	event: number;
	start: number;
	end: number;
}

export interface Measure {
	chips: Chip[];
	/** Sum of chip lengths (whole notes). */
	length: number;
	/** ABC text of the bar line that closes it, if any. */
	bar: string | null;
}

export interface Row {
	part: number;
	voice: number;
	label: string;
	instrument: string;
	percussion: boolean;
	measures: Measure[];
}

export interface System {
	/** First measure index. */
	from: number;
	/** Width of each measure in this system, in whole notes. */
	widths: number[];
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

export function rows(score: Score): Row[] {
	return score.parts.flatMap((part, pi) =>
		part.voices.map((voice, vi) => {
			const measures: Measure[] = [];
			let chips: Chip[] = [];
			voice.events.forEach((e, i) => {
				if (e.kind === 'bar') {
					measures.push(measure(chips, BAR_TEXT[e.bar]));
					chips = [];
					return;
				}
				chips.push({
					kind: e.kind,
					pitches: e.kind === 'note' ? [e.pitch] : e.kind === 'chord' ? e.pitches : [],
					length: e.dur.num / e.dur.den,
					tie: e.kind === 'rest' ? false : e.tie,
					event: i,
					start: e.span.start,
					end: e.span.end
				});
			});
			if (chips.length) measures.push(measure(chips, null));
			const name = part.name ?? part.id;
			return {
				part: pi,
				voice: vi,
				label: vi === 0 ? name : `${name} ${vi + 1}`,
				instrument: part.instrument.percussion ? 'Drums' : gmName(part.instrument.program),
				percussion: part.instrument.percussion,
				measures
			};
		})
	);
}

function measure(chips: Chip[], bar: string | null): Measure {
	return { chips, length: chips.reduce((s, c) => s + c.length, 0), bar };
}

/** Group measures into systems of `perSystem`, widths aligned across rows. */
export function systems(all: Row[], perSystem: number): System[] {
	const count = Math.max(0, ...all.map((r) => r.measures.length));
	const out: System[] = [];
	for (let from = 0; from < count; from += perSystem) {
		const widths: number[] = [];
		for (let m = from; m < Math.min(count, from + perSystem); m++) {
			widths.push(Math.max(1 / 4, ...all.map((r) => r.measures[m]?.length ?? 0)));
		}
		out.push({ from, widths });
	}
	return out;
}

/** Keys `part:voice:event` of the notes sounding at time `t` (seconds). */
export function activeKeys(timeline: Schedule, t: number): ReadonlySet<string> {
	const keys = new Set<string>();
	for (const n of timeline.notes) {
		if (n.start > t) break;
		if (t < n.start + n.dur) keys.add(`${n.part}:${n.voice}:${n.event}`);
	}
	return keys;
}

/** Width of a whole note in the block view, in px. */
export const WHOLE_PX = 160;

/** A chip's note name: the drum sound for percussion, else the pitch. */
export function noteLabel(row: Row, p: Pitch): string {
	return row.percussion ? drumLabel(midi(p)) : pitchName(p);
}
