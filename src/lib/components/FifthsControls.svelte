<script lang="ts">
	import { palette } from '$lib/stores/palette.svelte';
	import {
		FIFTHS_C_DEFAULT,
		FIFTHS_DIR_DEFAULT,
		PURE_RED_HUE,
		view
	} from '$lib/stores/view.svelte';
	import { T } from '$lib/UI/theme.svelte';
</script>

<label class="block text-sm">
	C hue: <b>{view.fifthsC.toFixed(2)}°</b>
	<span class={T.faint}
		>· G {palette.fifthHue(1).toFixed(1)}° · D {palette.fifthHue(2).toFixed(1)}° · A {palette
			.fifthHue(3)
			.toFixed(1)}° …</span
	>
	<input class="w-full" type="range" min="0" max="359.99" step="0.01" bind:value={view.fifthsC} />
</label>
<div class="mt-1 flex flex-wrap items-center gap-2 text-sm">
	<span class={T.muted}>Direction:</span>
	{#each [1, -1] as const as d (d)}
		<button
			class="rounded px-2 py-0.5 text-xs {view.fifthsDir === d ? T.navActive : T.button}"
			onclick={() => (view.fifthsDir = d)}
			>{d > 0 ? '+30° per fifth' : '−30° per fifth (reversed)'}</button
		>
	{/each}
	<span class="mx-1 {T.faint}">|</span>
	<button
		class="rounded px-2 py-0.5 text-xs {T.button}"
		onclick={() => {
			view.fifthsDir = FIFTHS_DIR_DEFAULT;
			view.fifthsC = FIFTHS_C_DEFAULT;
		}}>A = 正紅 pure red ({PURE_RED_HUE.toFixed(1)}°), −30°</button
	>
	<button
		class="rounded px-2 py-0.5 text-xs {T.button}"
		onclick={() => (view.fifthsC = Math.round(palette.semitoneC * 2) / 2)}
		>C = semitone wheel C ({palette.semitoneC.toFixed(1)}°)</button
	>
</div>
