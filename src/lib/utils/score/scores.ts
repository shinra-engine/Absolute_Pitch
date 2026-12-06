// Loads the `scores` wasm compiler (ABC <-> Score IR) once, in the browser.

import init, { parseAbc, toAbc, type ParseError, type Score } from 'scores';

export type { Event as ScoreEvent, ParseError, Pitch, Score } from 'scores';

let ready: Promise<void> | null = null;

/** Fetch and instantiate scores_bg.wasm. Call from onMount, never during prerender. */
export function loadScores(): Promise<void> {
	ready ??= init().then(() => undefined);
	return ready;
}

export type ParseResult =
	| { ok: true; score: Score; abc: string }
	| { ok: false; error: ParseError };

/** Parse ABC and emit it back from the IR (round trip through the compiler). */
export function compileAbc(src: string): ParseResult {
	try {
		const score = parseAbc(src);
		return { ok: true, score, abc: toAbc(score) };
	} catch (e) {
		const error = e as ParseError;
		return {
			ok: false,
			error: error?.span ? error : { message: String(e), span: { start: 0, end: 0 } }
		};
	}
}
