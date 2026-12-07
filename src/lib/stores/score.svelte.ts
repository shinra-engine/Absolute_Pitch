// The score the page edits: its ABC source, compiled to the Score IR, the
// parts and rows drawn from it, and what is sounding during playback.

import { player } from './player.svelte';
import { activeKeys, rows } from '$lib/utils/score/layout';
import {
	compileAbc,
	loadScores,
	midiToAbc,
	scoreToMidi,
	scoreToMusicXml
} from '$lib/utils/score/scores';
import { download, fileStem } from '$lib/utils/download';

/** The tune the page opens with: four parts, each on its own instrument and clef. */
export const SAMPLE = `X:1
T:Colour ensemble
M:4/4
L:1/8
Q:1/4=96
V:fl name="Flute"
V:st name="Strings"
V:bs name="Bass" clef=bass-8
V:dr name="Drums" clef=perc
%%percmap F 36
%%percmap c 38
%%percmap g 42 x
%%percmap a 49 x
K:G
V:fl
%%MIDI program 73
d2 B2 G2 B2 | c2 A2 F2 A2 | B2 G2 E2 G2 | A4 D4 |
d2 g2 f2 e2 | d2 c2 B2 A2 | G2 B2 A2 F2 | G8 |]
V:st
%%MIDI program 48
"G""_I"[GBd]8 | "D7/F#""_V65"[FAc]8 | "Em""_vi"[EGB]8 | "D""_V"[DFA]8 |
"G""_I"[GBd]8 | "C/E""_IV6"[EGc]8 | "G/D""_I64"[DGB]4 "D7""_V7"[DFA]4 | "G""_I"[DGB]8 |]
V:bs
%%MIDI program 32
G,4 D4 | D,4 A,4 | E,4 B,4 | D,4 A,4 |
G,4 D4 | C4 G,4 | D,4 D,4 | G,8 |]
V:dr
%%MIDI channel 10
[Fg]2 g2 [cg]2 g2 | [Fg]2 g2 [cg]2 g2 | [Fg]2 g2 [cg]2 g2 | [Fg]2 [Fg]2 [cg]2 cc |
[Fg]2 g2 [cg]2 g2 | [Fg]2 g2 [cg]2 g2 | [Fg]2 g2 [cg]2 g2 | [Fa]8 |]
`;

/** What the score can be saved as, with the button label for each. */
export const EXPORTS = [
	{ format: 'abc', label: 'ABC' },
	{ format: 'midi', label: 'MIDI' },
	{ format: 'musicxml', label: 'MusicXML' }
] as const;
export type ExportFormat = (typeof EXPORTS)[number]['format'];

class ScoreStore {
	src = $state(SAMPLE);
	ready = $state(false);
	loadError = $state('');
	importError = $state('');

	result = $derived(this.ready ? compileAbc(this.src) : null);
	/** The compiled score, or null while loading or when the source has an error. */
	compiled = $derived(this.result?.ok ? this.result : null);
	rows = $derived(this.compiled ? rows(this.compiled.score) : []);
	parts = $derived(
		this.rows.filter((r) => r.voice === 0).map((r) => ({ name: r.label, instrument: r.instrument }))
	);
	/** IR keys of the notes sounding at the playback position. */
	active = $derived(
		this.compiled && player.playing
			? activeKeys(this.compiled.schedule, player.now)
			: new Set<string>()
	);

	/** Load the wasm compiler. Call from onMount: never during prerender. */
	load() {
		loadScores().then(
			() => (this.ready = true),
			(e) => (this.loadError = String(e))
		);
	}

	/** Go back to the sample tune. */
	reset() {
		this.src = SAMPLE;
	}

	/** Replace the source with a MIDI file, quantised to 1/grid notes. */
	async importMidi(file: File, grid: number) {
		this.importError = '';
		try {
			player.stop();
			this.src = midiToAbc(new Uint8Array(await file.arrayBuffer()), grid);
		} catch (err) {
			this.importError = `${file.name}: ${err instanceof Error ? err.message : String(err)}`;
		}
	}

	/** Save the score: ABC as written, or MIDI / MusicXML from the IR. */
	export(format: ExportFormat) {
		if (!this.compiled) return;
		const { score } = this.compiled;
		const stem = fileStem(score.title);
		const file = {
			abc: () => [this.src, 'abc', 'text/vnd.abc'] as const,
			midi: () => [scoreToMidi(score), 'mid', 'audio/midi'] as const,
			musicxml: () =>
				[scoreToMusicXml(score), 'musicxml', 'application/vnd.recordare.musicxml+xml'] as const
		}[format];
		const [data, ext, type] = file();
		download(data as BlobPart, `${stem}.${ext}`, type);
	}

	togglePlay() {
		if (player.playing) player.stop();
		else if (this.compiled) player.play(this.compiled.score, this.compiled.schedule);
	}
}

export const scoreStore = new ScoreStore();
