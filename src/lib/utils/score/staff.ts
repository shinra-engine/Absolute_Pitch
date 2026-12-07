// Links abcjs's engraved staff to the Score IR: every drawn note is matched to
// its IR event by source offset (abcjs startChar = IR span.start, both UTF-16),
// so noteheads take the pitch colours and playback can light notes and move a
// bar cursor, measure by measure.

import type { AbcElem, AbsoluteElement, TuneObject } from 'abcjs';
import { midi } from './color';
import type { Pitch, Schedule, Score } from './scores';

/** abcjs sets this on drawn notes when `add_classes` is on. */
type Drawn = AbsoluteElement & { counters?: { line: number; measure: number } };

interface StaffNote {
	group: SVGGElement;
	/** Noteheads, lowest pitch first, paired with `pitches`. */
	heads: SVGGraphicsElement[];
	pitches: Pitch[];
	percussion: boolean;
	line: number;
	measure: number;
}

export interface StaffIndex {
	svg: SVGSVGElement;
	/** By IR key `part:voice:event`. */
	notes: Map<string, StaffNote>;
	/** Every scheduled note in time order, with the drawn note it belongs to. */
	timeline: { start: number; note: StaffNote }[];
	/** Notes in each `line:measure`, for the cursor's width. */
	measures: Map<string, StaffNote[]>;
	lit: StaffNote[];
	cursor: SVGRectElement | null;
	cursorAt: string;
}

const CURSOR_FILL = 'rgb(59 130 246 / 0.18)';
const GLOW = 'drop-shadow(0 0 3px rgb(59 130 246))';

export function indexStaff(
	tune: TuneObject,
	host: HTMLElement,
	src: string,
	score: Score,
	schedule: Schedule
): StaffIndex | null {
	const svg = host.querySelector('svg');
	if (!svg) return null;

	const byStart = new Map<number, { key: string; pitches: Pitch[]; percussion: boolean }>();
	score.parts.forEach((part, pi) =>
		part.voices.forEach((voice, vi) =>
			voice.events.forEach((e, ei) => {
				const pitches = e.kind === 'note' ? [e.pitch] : e.kind === 'chord' ? e.pitches : null;
				if (!pitches) return;
				byStart.set(e.span.start, {
					key: `${pi}:${vi}:${ei}`,
					pitches: [...pitches].sort((a, b) => midi(a) - midi(b)),
					percussion: part.instrument.percussion
				});
			})
		)
	);

	const notes = new Map<string, StaffNote>();
	const measures = new Map<string, StaffNote[]>();
	for (const line of tune.lines) {
		for (const staff of line.staff ?? []) {
			for (const voice of staff.voices ?? []) {
				for (const item of voice as AbcElem[]) {
					const abs = item.abselem as Drawn | undefined;
					const group = abs?.elemset?.[0] as SVGGElement | undefined;
					if (item.el_type !== 'note' || item.startChar == null || !abs?.counters || !group)
						continue;
					// abcjs counts what is written before a note (spaces, chord symbols,
					// decorations) as part of it; the IR starts at the note itself.
					let at = item.startChar;
					const end = item.endChar ?? src.length;
					while (at < end && !byStart.has(at)) at++;
					const ir = byStart.get(at);
					if (!ir) continue;
					const heads = Array.from(
						group.querySelectorAll<SVGGraphicsElement>('.abcjs-notehead')
					).sort((a, b) => b.getBBox().y - a.getBBox().y);
					const note: StaffNote = {
						group,
						heads,
						pitches: ir.pitches,
						percussion: ir.percussion,
						line: abs.counters.line,
						measure: abs.counters.measure
					};
					notes.set(ir.key, note);
					const m = `${note.line}:${note.measure}`;
					if (!measures.has(m)) measures.set(m, []);
					measures.get(m)!.push(note);
				}
			}
		}
	}

	const timeline: StaffIndex['timeline'] = [];
	for (const n of schedule.notes) {
		const note = notes.get(`${n.part}:${n.voice}:${n.event}`);
		if (note) timeline.push({ start: n.start, note });
	}

	return { svg, notes, timeline, measures, lit: [], cursor: null, cursorAt: '' };
}

/** Colour each notehead by its pitch; drums keep the ink colour. */
export function paintStaff(index: StaffIndex, colorOf: (p: Pitch) => string) {
	for (const n of index.notes.values()) {
		if (n.percussion) continue;
		n.heads.forEach((h, i) => {
			h.style.fill = colorOf(n.pitches[Math.min(i, n.pitches.length - 1)]);
		});
	}
}

/**
 * Glow the sounding notes and put the cursor on the bar being played at `now`
 * (seconds), scrolling it into view when it moves to another line. `now` null
 * clears both.
 */
export function followStaff(index: StaffIndex, active: ReadonlySet<string>, now: number | null) {
	for (const n of index.lit) n.group.style.filter = '';
	index.lit = [];
	if (now == null) {
		index.cursor?.remove();
		index.cursor = null;
		index.cursorAt = '';
		return;
	}
	for (const key of active) {
		const n = index.notes.get(key);
		if (!n) continue;
		n.group.style.filter = GLOW;
		index.lit.push(n);
	}

	// Last note started at or before now: its bar is the current one.
	const tl = index.timeline;
	let lo = 0;
	let hi = tl.length;
	while (lo < hi) {
		const mid = (lo + hi) >> 1;
		if (tl[mid].start <= now) lo = mid + 1;
		else hi = mid;
	}
	if (lo === 0) return;
	const { line, measure } = tl[lo - 1].note;
	const at = `${line}:${measure}`;
	if (at === index.cursorAt) return;
	const prevLine = index.cursorAt.split(':')[0];
	index.cursorAt = at;

	const wrapper = index.svg.querySelector<SVGGElement>(`.abcjs-staff-wrapper.abcjs-l${line}`);
	const inBar = index.measures.get(at) ?? [];
	if (!wrapper || !inBar.length) return;
	const rows = wrapper.getBBox();
	let x0 = Infinity;
	let x1 = -Infinity;
	for (const n of inBar) {
		const b = n.group.getBBox();
		x0 = Math.min(x0, b.x);
		x1 = Math.max(x1, b.x + b.width);
	}
	if (!index.cursor) {
		index.cursor = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
		index.cursor.setAttribute('fill', CURSOR_FILL);
		index.cursor.setAttribute('rx', '3');
		index.svg.insertBefore(index.cursor, index.svg.firstChild);
	}
	const pad = 6;
	index.cursor.setAttribute('x', String(x0 - pad));
	index.cursor.setAttribute('width', String(x1 - x0 + 2 * pad));
	index.cursor.setAttribute('y', String(rows.y));
	index.cursor.setAttribute('height', String(rows.height));
	if (String(line) !== prevLine) {
		index.cursor.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
	}
}
