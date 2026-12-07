// Loads the `scores` wasm compiler (ABC / MIDI <-> Score IR) once, in the browser.

import init, {
	gmName,
	parseAbc,
	parseMidi,
	schedule,
	toAbc,
	toMidi,
	toMusicXml,
	type ParseError,
	type Schedule,
	type Score
} from 'scores';

export type {
	ChordName,
	Event as ScoreEvent,
	Harmony,
	HarmonyMark,
	Key,
	NoteName,
	ParseError,
	Part,
	Pitch,
	RomanNumeral,
	Schedule,
	ScheduledNote,
	Score,
	Step,
	Tone
} from 'scores';

export { gmName };

let ready: Promise<void> | null = null;

/** Fetch and instantiate scores_bg.wasm. Call from onMount, never during prerender. */
export function loadScores(): Promise<void> {
	ready ??= init().then(() => undefined);
	return ready;
}

export type ParseResult =
	| { ok: true; score: Score; abc: string; schedule: Schedule }
	| { ok: false; error: ParseError };

/** Parse ABC, emit it back from the IR, and lay out the playback timeline. */
export function compileAbc(src: string): ParseResult {
	try {
		const score = parseAbc(src);
		return { ok: true, score, abc: toAbc(score), schedule: schedule(score) };
	} catch (e) {
		const error = e as ParseError;
		return {
			ok: false,
			error: error?.span ? error : { message: String(e), span: { start: 0, end: 0 } }
		};
	}
}

/** MIDI file -> ABC text, quantised to 1/grid notes. Throws with a message. */
export function midiToAbc(bytes: Uint8Array, grid: number): string {
	return toAbc(parseMidi(bytes, grid));
}

/** The score as MusicXML 4.0: chord symbols and Roman numerals as <harmony>, other text as words. */
export function scoreToMusicXml(score: Score): string {
	return toMusicXml(score);
}

/** The score as a Standard MIDI File: one track per part, repeats played out. */
export function scoreToMidi(score: Score): Uint8Array {
	return toMidi(score);
}
