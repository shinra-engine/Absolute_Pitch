<script lang="ts">
	import { BEST, MAX_SHIFT, MIN_SHIFT } from '$lib/utils/color/review';
	import WalledSlider from '$lib/components/WalledSlider.svelte';
	import { view } from '$lib/stores/view.svelte';
	import { T } from '$lib/UI/theme.svelte';
</script>

<section class="mt-6 grid gap-4 rounded-lg p-4 sm:grid-cols-3 {T.cardBg}">
	<label class="block text-sm">
		Light shift: <b>{view.shift.toFixed(3)}</b> semitones ({(view.shift * 100).toFixed(0)} cents)
		<input
			class="w-full"
			type="range"
			min={MIN_SHIFT}
			max={MAX_SHIFT}
			step="0.001"
			bind:value={view.shift}
		/>
		<button
			class="mt-1 rounded px-2 py-0.5 text-xs {T.button}"
			onclick={() => (view.shift = BEST.shift)}
		>
			Reset to best ({BEST.shift.toFixed(3)})
		</button>
	</label>
	<div class="block text-sm">
		Lightness L: <b>{view.lightness.toFixed(2)}</b>
		<span class={T.faint}>· range {view.lightMin.toFixed(2)}–{view.lightMax.toFixed(2)}</span>
		<WalledSlider
			bind:min={view.lightMin}
			bind:max={view.lightMax}
			bind:value={view.lightness}
			lo={0}
			hi={1}
			step={0.01}
			label="Lightness"
		/>
	</div>
	<label class="block text-sm">
		Chroma C: <b>{view.chroma.toFixed(3)}</b>
		<input class="w-full" type="range" min="0" max="0.37" step="0.005" bind:value={view.chroma} />
	</label>
</section>
