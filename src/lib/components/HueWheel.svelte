<script lang="ts">
	import { hueRing, swatch, wheelPoint } from '$lib/utils/color/review';
	import { view } from '$lib/stores/view.svelte';
	import { T } from '$lib/UI/theme.svelte';

	/**
	 * rings: names from inner to outer. spokes: one note each, with one hue per ring;
	 * the note label sits outside the outer ring.
	 */
	let {
		rings,
		spokes,
		size = 360
	}: { rings: string[]; spokes: { label: string; hues: number[] }[]; size?: number } = $props();

	const c = $derived(size / 2);
	const radii = $derived(rings.map((_, i) => 92 + i * 30));
	const outer = $derived(radii[radii.length - 1]);
	const ring = $derived(hueRing(view.lightness, view.chroma));
</script>

<div class="relative" style="width: {size}px; height: {size}px">
	<div
		class="absolute rounded-full"
		style="inset: 6px; background: {ring}; mask: radial-gradient(circle, transparent {c -
			12}px, black {c - 11}px);"
	></div>
	<svg class="absolute inset-0" width={size} height={size} viewBox="0 0 {size} {size}">
		{#each radii as r (r)}
			<circle cx={c} cy={c} {r} fill="none" stroke={T.svgGuide} stroke-dasharray="2 3" />
		{/each}
		{#each spokes as s (s.label)}
			{@const pts = s.hues.map((h, i) => wheelPoint(h, radii[i], c))}
			<polyline
				points={pts.map((p) => `${p.x},${p.y}`).join(' ')}
				fill="none"
				stroke={T.svgLine}
				stroke-width="1"
			/>
			{#each pts as p, i (i)}
				<circle
					cx={p.x}
					cy={p.y}
					r="9"
					fill={swatch(s.hues[i], view.lightness, view.chroma)}
					stroke={T.svgDotStroke}
				/>
			{/each}
			{@const t = wheelPoint(s.hues[s.hues.length - 1], outer + 22, c)}
			<text
				x={t.x}
				y={t.y}
				font-size="11"
				text-anchor="middle"
				dominant-baseline="middle"
				fill={T.svgLabel}>{s.label}</text
			>
		{/each}
		{#each rings as name, i (name)}
			<text
				x={c}
				y={c + (i - (rings.length - 1) / 2) * 13}
				font-size="11"
				text-anchor="middle"
				dominant-baseline="middle"
				fill={T.svgHint}>{['inner', 'middle', 'outer'][i] ?? `ring ${i + 1}`}: {name}</text
			>
		{/each}
	</svg>
</div>
