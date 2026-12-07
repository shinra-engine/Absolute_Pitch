<script lang="ts">
	import { T } from '$lib/UI/theme.svelte';
	import type { Pitch, Schedule, Score } from '$lib/utils/score/scores';
	import { paintChords, type DrawnChords } from '$lib/utils/score/chordDraw';
	import { engrave } from '$lib/utils/score/engrave';
	import { followStaff, paintStaff, type StaffIndex } from '$lib/utils/score/staff';

	let {
		src,
		score,
		schedule,
		perSystem,
		colorOf,
		active,
		now,
		onselect
	}: {
		/** The ABC the IR was parsed from: drawn notes map back to it by offset. */
		src: string;
		score: Score;
		schedule: Schedule;
		perSystem: number;
		colorOf: (p: Pitch) => string;
		active: ReadonlySet<string>;
		/** Playback position in seconds, or null when stopped. */
		now: number | null;
		onselect: (start: number, end: number) => void;
	} = $props();

	let host: HTMLDivElement | undefined = $state();
	let index: StaffIndex | null = $state.raw(null);
	let chords: DrawnChords | null = $state.raw(null);
	let error = $state('');

	// Engrave whenever the source, layout or ink colour changes.
	$effect(() => {
		if (!host) return;
		let stale = false;
		engrave(host, src, score, schedule, { perSystem, ink: T.staffInk, onselect }).then(
			(drawn) => {
				if (stale) return;
				error = '';
				index = drawn.index;
				chords = drawn.chords;
			},
			(e) => (error = `Could not load the staff renderer: ${e}`)
		);
		return () => {
			stale = true;
		};
	});

	$effect(() => {
		if (index) paintStaff(index, colorOf);
	});

	$effect(() => {
		if (chords) paintChords(chords, colorOf);
	});

	$effect(() => {
		if (index) followStaff(index, active, now);
	});
</script>

{#if error}<p class="text-sm {T.error}">{error}</p>{/if}
<div class="max-h-[70vh] overflow-auto rounded-lg p-2 {T.cardBg}">
	<div bind:this={host}></div>
</div>
