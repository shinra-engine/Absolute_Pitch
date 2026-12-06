<script lang="ts">
	import { T } from '$lib/UI/theme.svelte';
	import { midi } from '$lib/utils/score/color';
	import { drumLabel } from '$lib/utils/score/gm';
	import { pitchName, type Chip, type Row, type System } from '$lib/utils/score/layout';
	import type { Pitch } from '$lib/utils/score/scores';

	let {
		rows,
		systems,
		colorOf,
		active,
		onselect
	}: {
		rows: Row[];
		systems: System[];
		colorOf: (p: Pitch) => string;
		/** Keys `part:voice:event` of the chips sounding now. */
		active: ReadonlySet<string>;
		onselect: (chip: Chip) => void;
	} = $props();

	/** Width of a whole note in px. */
	const WHOLE = 160;

	const label = (r: Row, p: Pitch) => (r.percussion ? drumLabel(midi(p)) : pitchName(p));
</script>

<div class="space-y-6">
	{#each systems as sys (sys.from)}
		<section class="overflow-x-auto rounded-lg p-3 {T.cardBg}">
			<div class="mb-1 font-mono text-xs {T.faint}">bar {sys.from + 1}</div>
			{#each rows as r (`${r.part}:${r.voice}`)}
				<div class="flex items-end border-b py-1 {T.rowBorder}">
					<div class="w-36 shrink-0 pr-2 text-xs leading-tight">
						<div class="truncate font-medium {T.body}" title={r.label}>{r.label}</div>
						{#if r.voice === 0}<div class="truncate {T.faint}">{r.instrument}</div>{/if}
					</div>
					{#each sys.widths as w, k (k)}
						{@const m = r.measures[sys.from + k]}
						<div
							class="flex shrink-0 items-end gap-px border-r px-0.5 {T.border}"
							style="width: {w * WHOLE + 8}px"
						>
							{#each m?.chips ?? [] as c (c.event)}
								{@const on = active.has(`${r.part}:${r.voice}:${c.event}`)}
								<button
									class="flex shrink-0 flex-col-reverse gap-px rounded text-left {on
										? T.activeRing
										: ''}"
									style="width: {Math.max(6, c.length * WHOLE - 1)}px"
									title={c.pitches.map((p) => label(r, p)).join(' ') || 'rest'}
									onclick={() => onselect(c)}
								>
									{#if c.kind === 'rest'}
										<span class="block h-4 rounded border border-dashed opacity-40 {T.border}"
										></span>
									{:else}
										{#each c.pitches as p, j (j)}
											<span
												class="block h-4 truncate rounded px-0.5 text-[10px] leading-4 {r.percussion
													? T.drumChip
													: 'text-black/70'}"
												style={r.percussion ? '' : `background: ${colorOf(p)}`}
												>{label(r, p)}{c.tie ? '⁀' : ''}</span
											>
										{/each}
									{/if}
								</button>
							{/each}
						</div>
					{/each}
				</div>
			{/each}
		</section>
	{/each}
</div>
