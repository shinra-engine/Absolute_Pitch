// Engraves ABC onto the staff with abcjs, then links the drawing to the
// Score IR (note colours, playback) and typesets the chord symbols.

import { typesetChords, type DrawnChords } from './chordDraw';
import { indexStaff, type StaffIndex } from './staff';
import type { Schedule, Score } from './scores';

export interface Engraving {
	index: StaffIndex | null;
	chords: DrawnChords | null;
}

export interface EngraveOptions {
	/** Bars per system. */
	perSystem: number;
	/** Colour of staff lines, stems and text. */
	ink: string;
	/** Clicking a note selects this source range. */
	onselect: (start: number, end: number) => void;
}

/** Draw `src` into `host`. abcjs is loaded on first use, in the browser only. */
export async function engrave(
	host: HTMLElement,
	src: string,
	score: Score,
	schedule: Schedule,
	{ perSystem, ink, onselect }: EngraveOptions
): Promise<Engraving> {
	const abcjs = await import('abcjs');
	const [tune] = abcjs.renderAbc(host, src, {
		add_classes: true,
		responsive: 'resize',
		staffwidth: 1000,
		wrap: { minSpacing: 1.6, maxSpacing: 2.8, preferredMeasuresPerLine: perSystem },
		foregroundColor: ink,
		clickListener: (e) => {
			if (e.startChar != null && e.endChar != null) onselect(e.startChar, e.endChar);
		}
	});
	if (!tune) return { index: null, chords: null };
	return {
		index: indexStaff(tune, host, src, score, schedule),
		chords: typesetChords(tune, score.key)
	};
}
