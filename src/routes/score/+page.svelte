<script lang="ts">
	import { onMount } from 'svelte';
	import ColorControls from '$lib/components/ColorControls.svelte';
	import { view } from '$lib/stores/view.svelte';
	import { T } from '$lib/UI/theme.svelte';
	import { buildReview, swatch } from '$lib/utils/color/review';
	import { pitchHue } from '$lib/utils/score/color';
	import { measures, pitchName, type Chip } from '$lib/utils/score/layout';
	import { compileAbc, loadScores, type Pitch } from '$lib/utils/score/scores';

	const SAMPLE = `X:1
T:Colour walk
M:4/4
L:1/8
Q:1/4=100
K:C
C2 E2 G2 c2 | B>A G>F E2 D2 | ^F2 A2 d2 ^c2 | d8 |
_B,2 D2 F2 _B2 | A G F E D2 ^C2 | [CEG]4 [FAc]4 | [GBd]4 [CEGc]4 |]
`;

	let src = $state(SAMPLE);
	let ready = $state(false);
	let loadError = $state('');
	let editor: HTMLTextAreaElement | undefined = $state();

	onMount(() => {
		loadScores().then(
			() => (ready = true),
			(e) => (loadError = String(e))
		);
	});

	const result = $derived(ready ? compileAbc(src) : null);
	const review = $derived(buildReview(view.shift));
	const bars = $derived(result?.ok ? measures(result.score) : []);

	/** Width of a whole note in px. */
	const WHOLE = 192;

	function color(p: Pitch): string {
		const hue = pitchHue(p, view.scoreWheel, review, view.fifthsC, view.fifthsDir);
		return swatch(hue, view.lightness, view.chroma);
	}

	function select(c: Chip) {
		editor?.focus();
		editor?.setSelectionRange(c.start, c.end);
	}
</script>

<main class="mx-auto max-w-6xl p-6">
	<h1 class="text-3xl font-bold {T.heading}">樂譜 Score → colour</h1>
	<p class="mt-1 {T.muted}">
		ABC notation compiled to the Score IR by the <code>scores</code> wasm compiler; each note is coloured
		by its pitch. Click a note to select it in the source.
	</p>

	<ColorControls />

	<section class="mt-4 flex flex-wrap items-center gap-2 text-sm">
		<span class={T.muted}>Colour by:</span>
		{#each [['fifths', '五度圈 Circle of fifths'], ['semitone', 'Semitone wheel']] as const as [w, label] (w)}
			<button
				class="rounded px-2 py-0.5 text-xs {view.scoreWheel === w ? T.navActive : T.button}"
				onclick={() => (view.scoreWheel = w)}>{label}</button
			>
		{/each}
	</section>

	<section class="mt-4 grid gap-4 md:grid-cols-2">
		<label class="block text-sm">
			<span class={T.muted}>ABC source</span>
			<textarea
				bind:this={editor}
				bind:value={src}
				spellcheck="false"
				class="mt-1 h-64 w-full rounded border p-2 font-mono text-sm {T.cardBg} {T.body} {T.border}"
			></textarea>
		</label>
		<div class="text-sm">
			<span class={T.muted}>Emitted back from the IR</span>
			<pre
				class="mt-1 h-64 overflow-auto rounded border p-2 font-mono text-sm {T.cardBg} {T.body} {T.border}">{result?.ok
					? result.abc
					: ''}</pre>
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

	<section class="mt-6 flex flex-wrap items-end gap-y-4 rounded-lg p-4 {T.cardBg}">
		{#each bars as m, i (i)}
			<div class="flex items-end gap-0.5">
				{#each m.chips as c (c.start)}
					<button
						class="flex flex-col-reverse gap-0.5 rounded text-left"
						style="width: {Math.max(18, c.length * WHOLE)}px"
						title={c.pitches.map(pitchName).join(' ') || 'rest'}
						onclick={() => select(c)}
					>
						{#if c.kind === 'rest'}
							<span class="block h-6 rounded border border-dashed {T.border}"></span>
						{:else}
							{#each c.pitches as p, j (j)}
								<span
									class="block h-6 truncate rounded px-1 text-xs leading-6 text-black/70"
									style="background: {color(p)}">{pitchName(p)}{c.tie ? ' ⁀' : ''}</span
								>
							{/each}
						{/if}
					</button>
				{/each}
				{#if m.bar}
					<span class="mx-1 self-stretch font-mono text-xs {T.faint}">{m.bar}</span>
				{/if}
			</div>
		{/each}
	</section>
</main>
