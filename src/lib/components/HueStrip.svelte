<script lang="ts">
	import { swatch } from '$lib/utils/color/review';
	import { view } from '$lib/stores/view.svelte';
	import { T } from '$lib/UI/theme.svelte';

	let {
		title,
		hint = '',
		items
	}: { title: string; hint?: string; items: { label: string; hue: number }[] } = $props();
</script>

<div>
	<div class="mb-1 text-sm font-semibold">
		{title}
		{#if hint}<span class="font-normal {T.faint}">· {hint}</span>{/if}
	</div>
	<div class="grid gap-1" style="grid-template-columns: repeat({items.length}, minmax(0, 1fr))">
		{#each items as item, i (i)}
			<div class="flex flex-col items-center">
				<div
					class="h-16 w-full rounded"
					style="background: {swatch(item.hue, view.lightness, view.chroma)}"
					title="{item.label} {item.hue.toFixed(1)}°"
				></div>
				<span class="mt-0.5 text-xs font-medium">{item.label}</span>
				<span class="text-[10px] {T.faint}">{item.hue.toFixed(0)}°</span>
			</div>
		{/each}
	</div>
</div>
