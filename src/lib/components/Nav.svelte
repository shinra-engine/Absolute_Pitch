<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { view } from '$lib/stores/view.svelte';
	import { T } from '$lib/UI/theme.svelte';

	const links = [
		{ route: '/', href: resolve('/'), label: 'Semitone wheel' },
		{ route: '/fifths', href: resolve('/fifths'), label: '五度圈 Circle of fifths' },
		{ route: '/score', href: resolve('/score'), label: '樂譜 Score' }
	];
</script>

<nav class="mx-auto flex max-w-6xl items-center gap-2 px-6 pt-4 text-sm">
	{#each links as l (l.route)}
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
