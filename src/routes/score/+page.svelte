<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import ColorControls from '$lib/components/ColorControls.svelte';
	import PartMixer from '$lib/components/PartMixer.svelte';
	import ScoreSystems from '$lib/components/ScoreSystems.svelte';
	import { player } from '$lib/stores/player.svelte';
	import { view } from '$lib/stores/view.svelte';
	import { T } from '$lib/UI/theme.svelte';
	import { buildReview, swatch } from '$lib/utils/color/review';
	import { pitchHue } from '$lib/utils/score/color';
	import { activeKeys, rows, systems, type Chip } from '$lib/utils/score/layout';
	import { compileAbc, loadScores, midiToAbc, type Pitch } from '$lib/utils/score/scores';

	const SAMPLE = `X:1
T:Colour ensemble
M:4/4
L:1/8
Q:1/4=96
V:fl name="Flute"
V:st name="Strings"
V:bs name="Bass"
V:dr name="Drums"
K:G
V:fl
%%MIDI program 73
d2 B2 G2 B2 | c2 A2 F2 A2 | B2 G2 E2 G2 | A4 D4 |
d2 g2 f2 e2 | d2 c2 B2 A2 | G2 B2 A2 F2 | G8 |]
V:st
%%MIDI program 48
[GBd]8 | [FAc]8 | [EGB]8 | [DFA]8 |
[GBd]8 | [EGc]8 | [DGB]4 [DFA]4 | [DGB]8 |]
V:bs
%%MIDI program 32
G,,4 D,4 | D,,4 A,,4 | E,,4 B,,4 | D,,4 A,,4 |
G,,4 D,4 | C,4 G,,4 | D,,4 D,,4 | G,,8 |]
V:dr
%%MIDI channel 10
[C,,^F,,]2 ^F,,2 [D,,^F,,]2 ^F,,2 | [C,,^F,,]2 ^F,,2 [D,,^F,,]2 ^F,,2 |
[C,,^F,,]2 ^F,,2 [D,,^F,,]2 ^F,,2 | [C,,^F,,]2 [C,,^F,,]2 [D,,^F,,]2 D,,D,, |
[C,,^F,,]2 ^F,,2 [D,,^F,,]2 ^F,,2 | [C,,^F,,]2 ^F,,2 [D,,^F,,]2 ^F,,2 |
[C,,^F,,]2 ^F,,2 [D,,^F,,]2 ^F,,2 | [C,,^A,,]8 |]
`;

	let src = $state(SAMPLE);
	let ready = $state(false);
	let loadError = $state('');
	let importError = $state('');
	let grid = $state(16);
	let perSystem = $state(4);
	let editor: HTMLTextAreaElement | undefined = $state();

	onMount(() => {
		loadScores().then(
			() => (ready = true),
			(e) => (loadError = String(e))
		);
	});
	onDestroy(() => player.stop());

	const result = $derived(ready ? compileAbc(src) : null);
	const score = $derived(result?.ok ? result : null);
	const review = $derived(buildReview(view.shift));
	const scoreRows = $derived(score ? rows(score.score) : []);
	const scoreSystems = $derived(systems(scoreRows, perSystem));
	const parts = $derived(
		scoreRows.filter((r) => r.voice === 0).map((r) => ({ name: r.label, instrument: r.instrument }))
	);
	$effect(() => player.syncParts(parts.length));

	/** Chips sounding at the playback position. */
	const active = $derived(
		score && player.playing ? activeKeys(score.schedule, player.now) : new Set<string>()
	);

	function colorOf(p: Pitch): string {
		const hue = pitchHue(p, view.scoreWheel, review, view.fifthsC, view.fifthsDir);
		return swatch(hue, view.lightness, view.chroma);
	}

	function select(c: Chip) {
		editor?.focus();
		editor?.setSelectionRange(c.start, c.end);
	}

	function togglePlay() {
		if (player.playing) player.stop();
		else if (score) player.play(score.score, score.schedule);
	}

	async function importMidi(e: Event) {
		const file = (e.currentTarget as HTMLInputElement).files?.[0];
		if (!file) return;
		importError = '';
		try {
			player.stop();
			src = midiToAbc(new Uint8Array(await file.arrayBuffer()), grid);
		} catch (err) {
			importError = `${file.name}: ${err instanceof Error ? err.message : String(err)}`;
		}
	}

	const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
</script>

<main class="mx-auto max-w-6xl p-6">
	<h1 class="text-3xl font-bold {T.heading}">總譜 Full score → colour</h1>
	<p class="mt-1 {T.muted}">
		ABC or a MIDI file compiled to the Score IR by the <code>scores</code> wasm compiler. Every part
		is one row; each note is coloured by its pitch, and all parts play together on their own instruments.
		Click a note to select it in the source.
	</p>

	<ColorControls />

	<section class="mt-4 flex flex-wrap items-center gap-3 rounded-lg p-4 text-sm {T.cardBg}">
		<button
			class="rounded px-4 py-1 font-medium {player.playing ? T.navActive : T.button}"
			disabled={!score || player.loading}
			onclick={togglePlay}
		>
			{player.loading ? 'Loading instruments…' : player.playing ? '■ Stop' : '▶ Play'}
		</button>
		{#if score}
			<span class="font-mono {T.muted}"
				>{fmt(player.playing ? player.now : 0)} / {fmt(score.schedule.duration)}</span
			>
		{/if}
		<span class={T.muted}>Colour by:</span>
		{#each [['fifths', '五度圈 Fifths'], ['semitone', 'Semitones']] as const as [w, label] (w)}
			<button
				class="rounded px-2 py-0.5 text-xs {view.scoreWheel === w ? T.navActive : T.button}"
				onclick={() => (view.scoreWheel = w)}>{label}</button
			>
		{/each}
		<label class="ml-auto {T.muted}">
			Bars per line
			<input
				class="w-14 rounded border px-1 {T.border}"
				type="number"
				min="1"
				max="16"
				bind:value={perSystem}
			/>
		</label>
	</section>
	{#if player.error}<p class="mt-2 text-sm {T.error}">{player.error}</p>{/if}

	{#if parts.length}
		<section class="mt-4 rounded-lg p-4 {T.cardBg}">
			<PartMixer {parts} />
		</section>
	{/if}

	<section class="mt-4 grid gap-4 md:grid-cols-2">
		<div class="text-sm">
			<div class="flex flex-wrap items-center gap-2">
				<span class={T.muted}>ABC source</span>
				<label class="ml-auto rounded px-2 py-0.5 text-xs {T.button}">
					Open MIDI…
					<input class="hidden" type="file" accept=".mid,.midi,audio/midi" onchange={importMidi} />
				</label>
				<label class="text-xs {T.muted}">
					grid 1/
					<select class="rounded border {T.border} {T.cardBg}" bind:value={grid}>
						{#each [8, 12, 16, 24, 32] as g (g)}<option value={g}>{g}</option>{/each}
					</select>
				</label>
				<button class="rounded px-2 py-0.5 text-xs {T.button}" onclick={() => (src = SAMPLE)}
					>Sample</button
				>
			</div>
			<textarea
				bind:this={editor}
				bind:value={src}
				spellcheck="false"
				class="mt-1 h-64 w-full rounded border p-2 font-mono text-xs {T.cardBg} {T.body} {T.border}"
			></textarea>
			{#if importError}<p class="text-xs {T.error}">{importError}</p>{/if}
		</div>
		<div class="text-sm">
			<span class={T.muted}>Emitted back from the IR</span>
			<pre
				class="mt-1 h-64 overflow-auto rounded border p-2 font-mono text-xs {T.cardBg} {T.body} {T.border}">{score?.abc ??
					''}</pre>
		</div>
	</section>

	{#if loadError}
		<p class="mt-4 {T.error}">Could not load the wasm compiler: {loadError}</p>
	{:else if !result}
		<p class="mt-4 {T.muted}">Loading the wasm compiler…</p>
	{:else if !result.ok}
		<p class="mt-4 font-mono text-sm {T.error}">
			{result.error.message} at {result.error.span.start}:
			<b>{src.slice(result.error.span.start, result.error.span.end) || '⏎'}</b>
		</p>
	{/if}

	<div class="mt-6">
		<ScoreSystems rows={scoreRows} systems={scoreSystems} {colorOf} {active} onselect={select} />
	</div>
</main>
