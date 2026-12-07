<script lang="ts">
	import { resolve } from '$app/paths';
	import { view } from '$lib/stores/view.svelte';
	import { T } from '$lib/UI/theme.svelte';

	/** Also show the circle-of-fifths settings. */
	let { fifths = false }: { fifths?: boolean } = $props();
</script>

<p class="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm {T.muted}">
	<span>Light shift <b>{view.shift.toFixed(3)}</b></span>
	<span>L <b>{view.lightness.toFixed(2)}</b></span>
	<span>C <b>{view.chroma.toFixed(3)}</b></span>
	{#if fifths}
		<span
			>Fifths: C <b>{view.fifthsC.toFixed(1)}°</b>, <b>{view.fifthsDir > 0 ? '+' : '−'}30°</b></span
		>
	{/if}
	<a class="rounded px-2 py-0.5 text-xs {T.button}" href={resolve('/config')}>設定 Config</a>
</p>
