<script lang="ts">
	import type { Handle } from '$lib/types/slider';
	import { moveHandle, positionToValue, valueToPercent } from '$lib/utils/slider';
	import { T } from '$lib/UI/theme.svelte';

	let {
		min = $bindable(),
		max = $bindable(),
		value = $bindable(),
		lo = 0,
		hi = 1,
		step = 0.01,
		label = 'value'
	}: {
		min: number;
		max: number;
		value: number;
		lo?: number;
		hi?: number;
		step?: number;
		label?: string;
	} = $props();

	let track: HTMLDivElement | undefined = $state();
	let dragging: Handle | null = $state(null);

	const pct = (v: number) => valueToPercent(v, lo, hi);

	function apply(handle: Handle, x: number) {
		const r = moveHandle({ min, max, value }, handle, x, lo, hi, step);
		min = r.min;
		max = r.max;
		value = r.value;
	}

	function fromPointer(e: PointerEvent): number {
		const rect = track!.getBoundingClientRect();
		return positionToValue((e.clientX - rect.left) / rect.width, lo, hi, step);
	}

	function start(handle: Handle, e: PointerEvent) {
		e.preventDefault();
		e.stopPropagation();
		dragging = handle;
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
		apply(handle, fromPointer(e));
	}

	function move(e: PointerEvent) {
		if (dragging) apply(dragging, fromPointer(e));
	}

	function end() {
		dragging = null;
	}

	function key(handle: Handle, e: KeyboardEvent) {
		const current = handle === 'min' ? min : handle === 'max' ? max : value;
		const d =
			e.key === 'ArrowLeft' || e.key === 'ArrowDown'
				? -step
				: e.key === 'ArrowRight' || e.key === 'ArrowUp'
					? step
					: 0;
		if (!d) return;
		e.preventDefault();
		apply(handle, current + d);
	}
</script>

<div class="relative h-16 touch-none select-none">
	<!-- Track: click anywhere to move the thumb (it stays between the walls) -->
	<div
		bind:this={track}
		class="absolute top-1/2 right-0 left-0 h-2 -translate-y-1/2 cursor-pointer rounded-full {T.track}"
		role="presentation"
		onpointerdown={(e) => start('value', e)}
		onpointermove={move}
		onpointerup={end}
		onpointercancel={end}
	>
		<div
			class="absolute top-0 h-full rounded-full {T.trackFill}"
			style="left: {pct(min)}%; width: {pct(max) - pct(min)}%"
		></div>
	</div>

	<!-- Walls: long vertical lines across the bar -->
	{#each ['min', 'max'] as const as w (w)}
		{@const v = w === 'min' ? min : max}
		<div
			class="absolute top-0 bottom-0 flex w-5 -translate-x-1/2 cursor-ew-resize justify-center outline-none focus-visible:ring-2 {T.focus}"
			style="left: {pct(v)}%"
			role="slider"
			tabindex="0"
			aria-label="{label} {w}"
			aria-valuemin={lo}
			aria-valuemax={hi}
			aria-valuenow={v}
			onpointerdown={(e) => start(w, e)}
			onpointermove={move}
			onpointerup={end}
			onpointercancel={end}
			onkeydown={(e) => key(w, e)}
		>
			<div class="h-full w-0.5 {dragging === w ? T.wallActive : T.wall}"></div>
			<span
				class="absolute -top-0.5 text-[10px] font-semibold {T.muted} {w === 'min'
					? 'right-3'
					: 'left-3'}">{v.toFixed(2)}</span
			>
		</div>
	{/each}

	<!-- Thumb -->
	<div
		class="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 shadow outline-none focus-visible:ring-2 {T.thumb} {T.focus} {dragging ===
		'value'
			? 'cursor-grabbing'
			: 'cursor-grab'}"
		style="left: {pct(value)}%"
		role="slider"
		tabindex="0"
		aria-label={label}
		aria-valuemin={min}
		aria-valuemax={max}
		aria-valuenow={value}
		onpointerdown={(e) => start('value', e)}
		onpointermove={move}
		onpointerup={end}
		onpointercancel={end}
		onkeydown={(e) => key('value', e)}
	></div>
</div>
