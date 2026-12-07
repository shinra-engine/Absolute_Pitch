<script lang="ts">
	import { page } from '$app/state';
	import { LINKS } from '$lib/stores/nav';
	import { view } from '$lib/stores/view.svelte';
	import { T } from '$lib/UI/theme.svelte';
</script>

<nav class="mx-auto flex max-w-6xl items-center gap-2 px-6 pt-4 text-sm">
	{#each LINKS as l (l.route)}
		<a href={l.href} class="rounded px-3 py-1 {page.route.id === l.route ? T.navActive : T.navIdle}"
			>{l.label}</a
		>
	{/each}
	<button
		class="ml-auto rounded px-3 py-1 {T.button}"
		onclick={() => (view.darkMode = !view.darkMode)}
	>
		{view.darkMode ? 'Light' : 'Dark'} background
	</button>
</nav>
