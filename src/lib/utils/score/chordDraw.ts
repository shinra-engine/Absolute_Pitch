// Typesets the chord symbols and Roman numerals abcjs drew as plain text, from
// the harmony the scores compiler parsed: extensions raised, figures stacked
// (V⁶₅), polychords one over the other with a rule between, and every root and
// bass in its pitch colour.

import type { AbcElem, AbsoluteElement, TuneObject } from 'abcjs';
import { harmonyLines, type Run } from './chord';
import type { HarmonyMark, Pitch, Score } from './scores';

const NS = 'http://www.w3.org/2000/svg';

export interface DrawnChords {
	/** Text pieces that name a pitch, to colour. */
	pieces: { el: SVGTextElement; pitch: Pitch }[];
}

type ChordEntry = { name: string; position?: string };

/** Replace every chord symbol, polychord and Roman numeral with its typeset form. */
export function typesetChords(tune: TuneObject, score: Score): DrawnChords {
	// Every mark, by where its quoted text starts in the source.
	const marks: HarmonyMark[] = score.parts
		.flatMap((p) => p.voices.flatMap((v) => v.harmony ?? []))
		.sort((a, b) => a.span.start - b.span.start);
	const pieces: DrawnChords['pieces'] = [];
	for (const line of tune.lines) {
		for (const staff of line.staff ?? []) {
			for (const voice of staff.voices ?? []) {
				for (const item of voice as (AbcElem & { chord?: ChordEntry[] })[]) {
					const group = (item.abselem as AbsoluteElement | undefined)?.elemset?.[0] as
						| SVGGElement
						| undefined;
					if (!item.chord || !group || item.startChar == null) continue;
					// abcjs counts the quoted text before a note as part of it, in the order
					// written, the same order as the IR marks there.
					const end = item.endChar ?? item.startChar;
					const own = marks.filter((m) => m.span.start >= item.startChar! && m.span.start < end);
					if (own.length !== item.chord.length) continue;
					// abcjs draws them in the order they are written, one <text> per line.
					const queues = {
						chord: Array.from(group.querySelectorAll<SVGTextElement>('text.abcjs-chord')),
						annotation: Array.from(group.querySelectorAll<SVGTextElement>('text.abcjs-annotation'))
					};
					item.chord.forEach((c, k) => {
						const mark = own[k];
						const queue = mark.place === 'chord' ? queues.chord : queues.annotation;
						const els = queue.splice(0, c.name.split('\n').length);
						const lines = harmonyLines(mark.harmony);
						if (!lines || !els.length) return;
						for (const el of els) el.style.display = 'none';
						pieces.push(...draw(els[els.length - 1], lines));
					});
				}
			}
		}
	}
	return { pieces };
}

/** Colour every root and bass by its pitch. */
export function paintChords(drawn: DrawnChords, colorOf: (p: Pitch) => string) {
	for (const { el, pitch } of drawn.pieces) el.style.fill = colorOf(pitch);
}

/** Lay out one or two lines (two: a polychord) in place of abcjs's text. */
function draw(original: SVGTextElement, lines: Run[][]): DrawnChords['pieces'] {
	const style = getComputedStyle(original);
	const size = parseFloat(style.fontSize) || 12;
	const ink = style.fill;
	const x = parseFloat(original.getAttribute('x') ?? '0');
	const y = parseFloat(original.getAttribute('y') ?? '0');
	const anchor = original.getAttribute('text-anchor') ?? 'start';

	const g = document.createElementNS(NS, 'g');
	g.setAttribute('class', 'ap-chord');
	g.style.fontFamily = style.fontFamily;
	g.style.fontStyle = style.fontStyle;
	g.style.fontWeight = style.fontWeight;
	g.style.fill = ink;
	original.parentNode?.insertBefore(g, original);

	const pieces: DrawnChords['pieces'] = [];
	const text = (s: string, px: number, py: number, scale: number) => {
		const t = document.createElementNS(NS, 'text');
		t.setAttribute('x', String(px));
		t.setAttribute('y', String(py));
		t.setAttribute('font-size', String(size * scale));
		t.textContent = s;
		return t;
	};

	// Each line is laid out from 0, then centred over the widest.
	const rows = lines.map((runs, i) => {
		const row = document.createElementNS(NS, 'g');
		g.appendChild(row);
		const base = i === lines.length - 1 ? y : y - 1.35 * size;
		let cx = 0;
		for (const run of runs) {
			let w: number;
			if (run.role === 'stack') {
				const digits = run.text.split('');
				let colW = 0;
				digits.forEach((d, k) => {
					const t = text(d, cx, base + (k - digits.length + 1) * 0.58 * size + 0.2 * size, 0.62);
					row.appendChild(t);
					colW = Math.max(colW, t.getComputedTextLength());
				});
				w = colW + 0.08 * size;
			} else {
				const sup = run.role === 'sup';
				const t = text(run.text, cx, sup ? base - 0.45 * size : base, sup ? 0.7 : 1);
				row.appendChild(t);
				if (run.pitch) pieces.push({ el: t, pitch: run.pitch });
				w = t.getComputedTextLength() + (sup ? 0.05 * size : 0);
			}
			cx += w;
		}
		return { row, width: cx };
	});

	const width = Math.max(...rows.map((r) => r.width));
	const left = anchor === 'middle' ? x - width / 2 : anchor === 'end' ? x - width : x;
	for (const r of rows)
		r.row.setAttribute('transform', `translate(${left + (width - r.width) / 2} 0)`);
	if (lines.length === 2) {
		const rule = document.createElementNS(NS, 'line');
		const ry = y - 1.05 * size;
		rule.setAttribute('x1', String(left));
		rule.setAttribute('x2', String(left + width));
		rule.setAttribute('y1', String(ry));
		rule.setAttribute('y2', String(ry));
		rule.setAttribute('stroke', ink);
		rule.setAttribute('stroke-width', '1');
		g.appendChild(rule);
	}
	return pieces;
}
