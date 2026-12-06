<script lang="ts">
	import '../app.css';
	import Nav from '$lib/components/Nav.svelte';
	import { T } from '$lib/UI/theme.svelte';

	let { children } = $props();
</script>

<svelte:head>
	<title>Absolute Pitch</title>
</svelte:head>

<div class="min-h-screen {T.pageBg} {T.body}">
	<Nav />
	{@render children()}
</div>
