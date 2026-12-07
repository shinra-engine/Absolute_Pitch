<script lang="ts">
	import { T } from '$lib/UI/theme.svelte';
	import { bands, hueShift, lightShift, losses, original, type Rows } from '$lib/stores/formulas';
</script>

{#snippet table(rows: Rows)}
	<table class="mt-2 w-full text-sm">
		<tbody>
			{#each rows as [step, formula, note] (step)}
				<tr class="border-b align-top {T.rowBorder}">
					<td class="w-48 py-1 pr-3 font-medium">{step}</td>
					<td class="py-1 pr-3"><code>{formula}</code></td>
					<td class="py-1 {T.muted}">{note ?? ''}</td>
				</tr>
			{/each}
		</tbody>
	</table>
{/snippet}

<section class="mt-8 rounded-lg p-4 {T.cardBg}">
	<h3 class="text-lg font-semibold {T.heading}">備註 Notes: how the colour is made</h3>
	<p class="mt-1 text-sm {T.muted}">
		Raise a note by 39 octaves and its frequency becomes visible light. The octave from Gb5 to Gb6
		lands on 406.8–813.6 THz, which is roughly the visible spectrum.
	</p>

	<h4 class="mt-4 font-semibold">
		Original data <span class={T.faint}>· pure light, no wrap</span>
	</h4>
	{@render table(original)}

	<h4 class="mt-4 font-semibold">
		1. Light shift <span class={T.faint}>· closes the octave, so that Gb5 = Gb6</span>
	</h4>
	{@render table(lightShift)}
	<p class="mt-2 text-sm {T.muted}">
		Pure light runs from the red end down to 380 nm (violet); the rest of the octave goes back to
		red along the line of purples. So p and p + 1 give the same colour: every octave of a note gets
		the same hue. Notes below the red end wrap into the purples. The search keeps 620 nm ≤ λ_red ≤
		760 nm (−0.53 ≤ s ≤ 2.99), so the red end is still red and the octave still reaches violet.
	</p>

	<h4 class="mt-4 font-semibold">
		2. Hue shift <span class={T.faint}
			>· spaces the 12 notes evenly round the wheel, in order, with the least total change</span
		>
	</h4>
	{@render table(hueShift)}
	<p class="mt-2 text-sm {T.muted}">
		The hue does not depend on brightness: scaling XYZ by k scales L, a and b by ∛k, so atan2(b, a)
		stays the same. The hue is taken straight from XYZ, so spectral colours outside the sRGB gamut
		still get an exact hue.
	</p>

	<h4 class="mt-6 font-semibold">Loss by light shift</h4>
	<table class="mt-2 text-sm">
		<thead>
			<tr class="border-b text-right {T.border} {T.muted}">
				<th class="py-1 pr-4">Light shift (semitones)</th>
				<th class="pr-4">Red end (nm)</th>
				<th class="pr-4">RMS δ (°)</th>
				<th>max |δ| (°)</th>
			</tr>
		</thead>
		<tbody>
			{#each losses as l (l.shift)}
				<tr class="border-b text-right tabular-nums {T.rowBorder} {l.best ? 'font-bold' : ''}">
					<td class="py-1 pr-4">{l.shift.toFixed(3)}{l.best ? ' (best)' : ''}</td>
					<td class="pr-4">{l.redEndNm.toFixed(1)}</td>
					<td class="pr-4">{l.fit.rms.toFixed(1)}</td>
					<td>{l.fit.max.toFixed(1)}</td>
				</tr>
			{/each}
		</tbody>
	</table>

	<h4 class="mt-6 font-semibold">What the numbers show</h4>
	<ul class="mt-2 list-disc space-y-1 pl-5 text-sm">
		<li>
			<b>In the original data, the hue is not evenly spaced.</b> Each semitone is an equal step in frequency,
			but the hue jumps unevenly: at the red end (Gb5–Ab5) and the violet end (E6–Gb6) notes barely change
			(about 1°), while Bb5→B5 (68°) and Db6→D6 (64°) jump the most. Pure light alone does not close
			the octave (20° → 299°).
		</li>
		<li>
			<b>The best light shift is s ≈ +1.2 semitones</b> (red end 687.7 nm). It turns Gb into a purple
			(333°) and gives G its own red, which uses the empty purple range for one note.
		</li>
		<li>
			<b>The hue shift then costs RMS 23° per note.</b> It hardly moves G, C, Db or Gb (≤ 6°). The biggest
			moves are at the ends of the spectrum: A and Bb move about 28–42° toward yellow, because the red–orange
			end is crowded; D and Eb move about 34–42° back toward blue, because the violet end is crowded.
		</li>
		<li>
			<b>The loss curve is flat between s = 0.5 and 1.5</b> (RMS 23.0–23.2°), so any shift in that range
			gives nearly the same result.
		</li>
	</ul>

	<h4 class="mt-6 font-semibold">
		Colour bands <span class={T.faint}>· the Band column, a common textbook table</span>
	</h4>
	<table class="mt-2 text-sm">
		<thead>
			<tr class="border-b text-left {T.border} {T.muted}">
				<th class="py-1 pr-6">Colour</th>
				<th class="pr-6">λ (nm)</th>
				<th>f (THz)</th>
			</tr>
		</thead>
		<tbody>
			{#each bands as [name, nm, thz] (name)}
				<tr class="border-b {T.rowBorder}">
					<td class="py-1 pr-6">{name}</td>
					<td class="pr-6 tabular-nums">{nm}</td>
					<td class="tabular-nums">{thz}</td>
				</tr>
			{/each}
		</tbody>
	</table>
	<p class="mt-2 text-sm {T.muted}">
		Code: <code>src/lib/utils/color/pitch.ts</code> (original data and light shift),
		<code>equalize.ts</code> (hue shift and the search for s), <code>spectrum.ts</code>,
		<code>oklab.ts</code>, <code>cie1931.ts</code> (colour maths and the CIE table).
	</p>
</section>
