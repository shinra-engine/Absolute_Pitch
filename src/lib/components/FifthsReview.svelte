<script lang="ts">
	import { swatch } from '$lib/utils/color/review';
	import { hueDiff } from '$lib/utils/color/fifths';
	import FifthsControls from '$lib/components/FifthsControls.svelte';
	import HueStrip from '$lib/components/HueStrip.svelte';
	import HueWheel from '$lib/components/HueWheel.svelte';
	import { palette } from '$lib/stores/palette.svelte';
	import { view } from '$lib/stores/view.svelte';
	import { T } from '$lib/UI/theme.svelte';

	const fifths = $derived(palette.fifths);
</script>

<section>
	<h2 class="text-2xl font-bold {T.heading}">五度圈 Circle of fifths</h2>
	<p class="mt-1 {T.muted}">
		C → G → D → … → F, each fifth 30° round the hue wheel (+ or −). Compared with the semitone wheel
		and with the physical hue of each note.
	</p>

	<div class="mt-4 rounded-lg p-4 {T.cardBg}">
		<FifthsControls />
	</div>

	<p class="mt-3 text-sm {T.muted}">
		Distance from the physical hue (after light shift): fifths wheel RMS {fifths.rms.toFixed(1)}°,
		max {fifths.max.toFixed(1)}° · semitone wheel RMS {fifths.equalRms.toFixed(1)}°, max
		{fifths.equalMax.toFixed(1)}°
	</p>

	<section class="mt-6 space-y-3">
		<HueStrip
			title="Fifths wheel"
			hint="C {view.fifthsDir > 0 ? '+' : '−'}30° per fifth"
			items={palette.fifthsLoop.map((r) => ({ label: r.name, hue: r.fifths }))}
		/>
		<HueStrip
			title="Semitone wheel, same order"
			hint="equal hue page"
			items={palette.fifthsLoop.map((r) => ({ label: r.name, hue: r.equal }))}
		/>
		<HueStrip
			title="Physical hue, same order"
			hint="after light shift"
			items={palette.fifthsLoop.map((r) => ({ label: r.name, hue: r.light }))}
		/>
		<HueStrip
			title="Fifths wheel in chromatic order"
			hint="neighbouring semitones are 150° apart"
			items={palette.fifthsChromatic.map((r) => ({ label: r.name, hue: r.fifths }))}
		/>
	</section>

	<section class="mt-8 grid items-start gap-8 lg:grid-cols-[auto_1fr]">
		<HueWheel rings={['physical', 'semitone', 'fifths']} spokes={palette.fifthsSpokes} />

		<table class="w-full text-sm">
			<thead>
				<tr class="border-b text-left {T.border} {T.muted}">
					<th class="py-1">#</th>
					<th>Note</th>
					<th>Fifths wheel</th>
					<th>Semitone wheel</th>
					<th>Physical</th>
					<th class="text-right">δ fifths − physical</th>
				</tr>
			</thead>
			<tbody>
				{#each fifths.rows as row (row.name)}
					<tr class="border-b {T.rowBorder}">
						<td class="py-1 {T.faint}">{row.index}</td>
						<td class="font-medium">{row.name}</td>
						{#each [row.fifths, row.equal, row.light] as h, i (i)}
							<td>
								<span class="inline-flex items-center gap-2">
									<span
										class="inline-block h-5 w-8 rounded"
										style="background: {swatch(h, view.lightness, view.chroma)}"
									></span>
									{h.toFixed(1)}°
								</span>
							</td>
						{/each}
						<td class="text-right tabular-nums"
							>{row.delta >= 0 ? '+' : ''}{row.delta.toFixed(1)}
							<span class={T.faint}>({hueDiff(row.equal, row.light).toFixed(0)})</span></td
						>
					</tr>
				{/each}
			</tbody>
		</table>
	</section>
</section>
