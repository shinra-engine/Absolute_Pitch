<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import ConfigSummary from '$lib/components/ConfigSummary.svelte';
	import PartMixer from '$lib/components/PartMixer.svelte';
	import ScoreSystems from '$lib/components/ScoreSystems.svelte';
	import StaffView from '$lib/components/StaffView.svelte';
	import { palette } from '$lib/stores/palette.svelte';
	import { player } from '$lib/stores/player.svelte';
	import { EXPORTS, scoreStore } from '$lib/stores/score.svelte';
	import { view } from '$lib/stores/view.svelte';
	import { T } from '$lib/UI/theme.svelte';
	import { systems, type Chip } from '$lib/utils/score/layout';
	import { clock } from '$lib/utils/time';

	// UI only: what is shown, how it is laid out, the editor's selection.
	let grid = $state(16);
	let perSystem = $state(4);
	let editor: HTMLTextAreaElement | undefined = $state();
	let showStaff = $state(true);
	let showBlocks = $state(true);

	onMount(() => scoreStore.load());
	onDestroy(() => player.stop());

	const score = $derived(scoreStore.compiled);
	const result = $derived(scoreStore.result);
	const scoreSystems = $derived(systems(scoreStore.rows, perSystem));
	$effect(() => player.syncParts(scoreStore.parts.length));

	function selectRange(start: number, end: number) {
		editor?.focus();
		editor?.setSelectionRange(start, end);
	}
	const select = (c: Chip) => selectRange(c.start, c.end);

	function importMidi(e: Event) {
		const file = (e.currentTarget as HTMLInputElement).files?.[0];
		if (file) scoreStore.importMidi(file, grid);
	}
</script>

<main class="mx-auto max-w-6xl p-6">
	<h1 class="text-3xl font-bold {T.heading}">總譜 Full score → colour</h1>
	<p class="mt-1 {T.muted}">
		ABC or a MIDI file compiled to the Score IR by the <code>scores</code> wasm compiler. Every part
		is one row; each note is coloured by its pitch, and all parts play together on their own instruments.
		Click a note to select it in the source.
	</p>

	<ConfigSummary fifths={view.scoreWheel === 'fifths'} />

	<section class="mt-4 flex flex-wrap items-center gap-3 rounded-lg p-4 text-sm {T.cardBg}">
		<button
			class="rounded px-4 py-1 font-medium {player.playing ? T.navActive : T.button}"
			disabled={!score || player.loading}
			onclick={() => scoreStore.togglePlay()}
		>
			{player.loading ? 'Loading instruments…' : player.playing ? '■ Stop' : '▶ Play'}
		</button>
		{#if score}
			<span class="font-mono {T.muted}"
				>{clock(player.playing ? player.now : 0)} / {clock(score.schedule.duration)}</span
			>
		{/if}
		<span class="ml-auto {T.muted}">Show:</span>
		<button
			class="rounded px-2 py-0.5 text-xs {showStaff ? T.navActive : T.button}"
			onclick={() => (showStaff = !showStaff)}>五線譜 Staff</button
		>
		<button
			class="rounded px-2 py-0.5 text-xs {showBlocks ? T.navActive : T.button}"
			onclick={() => (showBlocks = !showBlocks)}>色塊 Blocks</button
		>
		<label class={T.muted}>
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

	{#if scoreStore.parts.length}
		<section class="mt-4 rounded-lg p-4 {T.cardBg}">
			<PartMixer parts={scoreStore.parts} />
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
				<button class="rounded px-2 py-0.5 text-xs {T.button}" onclick={() => scoreStore.reset()}
					>Sample</button
				>
				<span class="text-xs {T.muted}">Export</span>
				{#each EXPORTS as e (e.format)}
					<button
						class="rounded px-2 py-0.5 text-xs {T.button} disabled:opacity-50"
						disabled={!score}
						onclick={() => scoreStore.export(e.format)}>{e.label}</button
					>
				{/each}
			</div>
			<textarea
				bind:this={editor}
				bind:value={scoreStore.src}
				spellcheck="false"
				class="mt-1 h-64 w-full rounded border p-2 font-mono text-xs {T.cardBg} {T.body} {T.border}"
			></textarea>
			{#if scoreStore.importError}<p class="text-xs {T.error}">{scoreStore.importError}</p>{/if}
		</div>
		<div class="text-sm">
			<span class={T.muted}>Emitted back from the IR</span>
			<pre
				class="mt-1 h-64 overflow-auto rounded border p-2 font-mono text-xs {T.cardBg} {T.body} {T.border}">{score?.abc ??
					''}</pre>
		</div>
	</section>

	{#if scoreStore.loadError}
		<p class="mt-4 {T.error}">Could not load the wasm compiler: {scoreStore.loadError}</p>
	{:else if !result}
		<p class="mt-4 {T.muted}">Loading the wasm compiler…</p>
	{:else if !result.ok}
		<p class="mt-4 font-mono text-sm {T.error}">
			{result.error.message} at {result.error.span.start}:
			<b>{scoreStore.src.slice(result.error.span.start, result.error.span.end) || '⏎'}</b>
		</p>
	{/if}

	{#if score && showStaff}
		<div class="mt-6">
			<StaffView
				src={scoreStore.src}
				score={score.score}
				schedule={score.schedule}
				{perSystem}
				colorOf={palette.colorOf}
				active={scoreStore.active}
				now={player.playing ? player.now : null}
				onselect={selectRange}
			/>
		</div>
	{/if}
	{#if showBlocks}
		<div class="mt-6">
			<ScoreSystems
				rows={scoreStore.rows}
				systems={scoreSystems}
				colorOf={palette.colorOf}
				active={scoreStore.active}
				onselect={select}
			/>
		</div>
	{/if}
</main>
