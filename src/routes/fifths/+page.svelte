<script lang="ts">
	import { buildReview, swatch } from '$lib/utils/color/review';
	import { buildFifths, CHROMATIC, hueDiff } from '$lib/utils/color/fifths';
	import ColorControls from '$lib/components/ColorControls.svelte';
	import HueStrip from '$lib/components/HueStrip.svelte';
	import HueWheel from '$lib/components/HueWheel.svelte';
	import {
		FIFTHS_C_DEFAULT,
		FIFTHS_DIR_DEFAULT,
		PURE_RED_HUE,
		view
	} from '$lib/stores/view.svelte';
	import { T } from '$lib/UI/theme.svelte';

	const review = $derived(buildReview(view.shift));
	const fifths = $derived(buildFifths(review, view.fifthsC, view.fifthsDir));
	const semitoneC = $derived(fifths.rows[0].equal);
	const step = $derived(30 * view.fifthsDir);
	const at = (k: number) => (((view.fifthsC + step * k) % 360) + 360) % 360;

	const loop = $derived([...fifths.rows, fifths.rows[0]]);
	const byName = $derived(new Map(fifths.rows.map((r) => [r.name, r])));
	const chromatic = $derived([...CHROMATIC, 'C'].map((n) => byName.get(n)!));

	const spokes = $derived(
		fifths.rows.map((r) => ({ label: r.name, hues: [r.light, r.equal, r.fifths] }))
	);
</script>

<main class="mx-auto max-w-6xl p-6">
	<h1 class="text-3xl font-bold {T.heading}">五度圈 Circle of fifths → colour</h1>
	<p class="mt-1 {T.muted}">
		C → G → D → … → F, each fifth 30° round the hue wheel (+ or −). Compared with the semitone wheel
		and with the physical hue of each note.
	</p>

	<ColorControls />

	<section class="mt-4 rounded-lg p-4 text-sm {T.cardBg}">
		<label class="block">
			C hue: <b>{view.fifthsC.toFixed(2)}°</b>
			<span class={T.faint}
				>· G {at(1).toFixed(1)}° · D {at(2).toFixed(1)}° · A {at(3).toFixed(1)}° …</span
			>
			<input
				class="w-full"
				type="range"
				min="0"
				max="359.99"
				step="0.01"
				bind:value={view.fifthsC}
			/>
		</label>
		<div class="mt-1 flex flex-wrap items-center gap-2">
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
				onclick={() => (view.fifthsC = Math.round(semitoneC * 2) / 2)}
				>C = semitone wheel C ({semitoneC.toFixed(1)}°)</button
			>
		</div>
	</section>

	<p class="mt-3 text-sm {T.muted}">
		Distance from the physical hue (after light shift): fifths wheel RMS {fifths.rms.toFixed(1)}°,
		max {fifths.max.toFixed(1)}° · semitone wheel RMS {fifths.equalRms.toFixed(1)}°, max
		{fifths.equalMax.toFixed(1)}°
	</p>

	<section class="mt-6 space-y-3">
		<HueStrip
			title="Fifths wheel"
			hint="C {step > 0 ? '+' : '−'}30° per fifth"
			items={loop.map((r) => ({ label: r.name, hue: r.fifths }))}
		/>
		<HueStrip
			title="Semitone wheel, same order"
			hint="equal hue page"
			items={loop.map((r) => ({ label: r.name, hue: r.equal }))}
		/>
		<HueStrip
			title="Physical hue, same order"
			hint="after light shift"
			items={loop.map((r) => ({ label: r.name, hue: r.light }))}
		/>
		<HueStrip
			title="Fifths wheel in chromatic order"
			hint="neighbouring semitones are 150° apart"
			items={chromatic.map((r) => ({ label: r.name, hue: r.fifths }))}
		/>
	</section>

	<section class="mt-8 grid items-start gap-8 lg:grid-cols-[auto_1fr]">
		<HueWheel rings={['physical', 'semitone', 'fifths']} {spokes} />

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
</main>
