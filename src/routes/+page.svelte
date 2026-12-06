<script lang="ts">
	import { buildReview, swatch } from '$lib/utils/color/review';
	import ColorControls from '$lib/components/ColorControls.svelte';
	import HueStrip from '$lib/components/HueStrip.svelte';
	import HueWheel from '$lib/components/HueWheel.svelte';
	import { view } from '$lib/stores/view.svelte';
	import { T } from '$lib/UI/theme.svelte';

	const review = $derived(buildReview(view.shift));

	const stages = [
		{ key: 'original', label: 'Original', hint: 'pure light, no wrap' },
		{ key: 'light', label: '1. Light shift', hint: 'octave closed, Gb5 = Gb6' },
		{ key: 'equal', label: '2. Equal hue', hint: '30° apart, least change' }
	] as const;

	const spokes = $derived(
		review.rows.slice(0, 12).map((r) => ({
			label: r.note.replace(/\d+$/, ''),
			hues: [r.original, r.light, r.equal]
		}))
	);
</script>

<main class="mx-auto max-w-6xl p-6">
	<h1 class="text-3xl font-bold {T.heading}">Absolute Pitch: pitch → colour</h1>
	<p class="mt-1 {T.muted}">
		The 13 notes Gb5 to Gb6 at each stage. Lightness and chroma are fixed, so only the OKLCH hue
		changes.
	</p>

	<ColorControls />

	<p class="mt-3 text-sm {T.muted}">
		Red end {review.redEndNm.toFixed(1)} nm · wheel θ = {review.fit.theta.toFixed(1)}° · loss Σδ² =
		{review.fit.loss.toFixed(0)} deg² · RMS {review.fit.rms.toFixed(1)}° · max |δ|
		{review.fit.max.toFixed(1)}°
	</p>

	<section class="mt-6 space-y-3">
		{#each stages as stage (stage.key)}
			<HueStrip
				title={stage.label}
				hint={stage.hint}
				items={review.rows.map((r) => ({ label: r.note, hue: r[stage.key] }))}
			/>
		{/each}
	</section>

	<section class="mt-8 grid items-start gap-8 lg:grid-cols-[auto_1fr]">
		<HueWheel rings={['original', 'light shift', 'equal']} {spokes} />

		<table class="w-full text-sm">
			<thead>
				<tr class="border-b text-left {T.border} {T.muted}">
					<th class="py-1">Note</th>
					<th>Band</th>
					<th>Original</th>
					<th>1. Light shift</th>
					<th>2. Equal hue</th>
					<th class="text-right">δ</th>
				</tr>
			</thead>
			<tbody>
				{#each review.rows as row (row.note)}
					<tr class="border-b {T.rowBorder}">
						<td class="py-1 font-medium">{row.note}</td>
						<td class={T.muted}>{row.band}</td>
						{#each [row.original, row.light, row.equal] as h, i (i)}
							<td>
								<span class="inline-flex items-center gap-2">
									<span
										class="inline-block h-5 w-8 rounded"
										style="background: {swatch(h, view.lightness, view.chroma)}"
									></span>
									{h.toFixed(1)}°{#if i === 1 && row.lightSource === 'purple'}
										<span class="text-xs {T.accent}">purple</span>{/if}
								</span>
							</td>
						{/each}
						<td class="text-right tabular-nums"
							>{row.delta >= 0 ? '+' : ''}{row.delta.toFixed(1)}</td
						>
					</tr>
				{/each}
			</tbody>
		</table>
	</section>
</main>
