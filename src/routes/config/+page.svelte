<script lang="ts">
	import ColorControls from '$lib/components/ColorControls.svelte';
	import FifthsReview from '$lib/components/FifthsReview.svelte';
	import HueStrip from '$lib/components/HueStrip.svelte';
	import SemitoneReview from '$lib/components/SemitoneReview.svelte';
	import { palette } from '$lib/stores/palette.svelte';
	import { resetView, view } from '$lib/stores/view.svelte';
	import { T } from '$lib/UI/theme.svelte';
</script>

<main class="mx-auto max-w-6xl p-6">
	<h1 class="text-3xl font-bold {T.heading}">設定 Config</h1>
	<p class="mt-1 {T.muted}">
		The colour combination the score uses: pick it here while watching the hues, the wheels and the
		distances from the physical colour of each note. Saved in this browser.
		<button class="ml-2 rounded px-2 py-0.5 text-xs {T.button}" onclick={resetView}
			>Reset all</button
		>
	</p>

	<!-- Stays on screen so every change shows in the strips, wheels and distances below. -->
	<div class="sticky top-0 z-10 {T.pageBg}">
		<ColorControls />
	</div>

	<section class="mt-8">
		<h2 class="text-2xl font-bold {T.heading}">總譜 Score colouring</h2>
		<div class="mt-2 flex flex-wrap items-center gap-2 rounded-lg p-4 text-sm {T.cardBg}">
			<span class={T.muted}>Colour notes by:</span>
			{#each [['fifths', '五度圈 Fifths wheel'], ['semitone', '半音輪 Semitone wheel']] as const as [w, label] (w)}
				<button
					class="rounded px-2 py-0.5 text-xs {view.scoreWheel === w ? T.navActive : T.button}"
					onclick={() => (view.scoreWheel = w)}>{label}</button
				>
			{/each}
		</div>
		<div class="mt-3">
			<HueStrip title="Preview" hint="how the score colours each note" items={palette.preview} />
		</div>
	</section>

	<!-- Only the wheel that is chosen: its hues, wheel and distances. -->
	<div class="mt-10">
		{#if view.scoreWheel === 'fifths'}<FifthsReview />{:else}<SemitoneReview />{/if}
	</div>
</main>
