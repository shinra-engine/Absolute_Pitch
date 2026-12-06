<script lang="ts">
	import { audible, player } from '$lib/stores/player.svelte';
	import { T } from '$lib/UI/theme.svelte';

	let { parts }: { parts: { name: string; instrument: string }[] } = $props();

	const on = $derived(audible(player.mix));
</script>

<table class="w-full text-sm">
	<thead class={T.muted}>
		<tr>
			<th class="py-1 text-left font-normal">Part</th>
			<th class="text-left font-normal">Instrument</th>
			<th class="font-normal">Mute</th>
			<th class="font-normal">Solo</th>
			<th class="text-left font-normal">Volume</th>
		</tr>
	</thead>
	<tbody>
		{#each parts as p, i (i)}
			{@const m = player.mix[i]}
			{#if m}
				<tr class="border-t {T.rowBorder} {on[i] ? '' : 'opacity-50'}">
					<td class="py-1 {T.body}">{p.name}</td>
					<td class={T.muted}>{p.instrument}</td>
					<td class="text-center">
						<input
							type="checkbox"
							bind:checked={m.muted}
							onchange={() => player.applyMix()}
							aria-label="Mute {p.name}"
						/>
					</td>
					<td class="text-center">
						<input
							type="checkbox"
							bind:checked={m.solo}
							onchange={() => player.applyMix()}
							aria-label="Solo {p.name}"
						/>
					</td>
					<td>
						<input
							class="w-28"
							type="range"
							min="0"
							max="127"
							bind:value={m.volume}
							oninput={() => player.applyMix()}
							aria-label="Volume {p.name}"
						/>
					</td>
				</tr>
			{/if}
		{/each}
	</tbody>
</table>
