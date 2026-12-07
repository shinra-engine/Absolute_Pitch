<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import Nav from '$lib/components/Nav.svelte';
	import { loadView, saveView } from '$lib/stores/view.svelte';
	import { T } from '$lib/UI/theme.svelte';

	let { children } = $props();

	let loaded = $state(false);
	onMount(() => {
		loadView();
		loaded = true;
	});
	// Save on every change (saveView reads every field) once the saved settings are in.
	$effect(() => {
		if (loaded) saveView();
	});
</script>

<svelte:head>
	<title>Absolute Pitch</title>
</svelte:head>

<div class="min-h-screen {T.pageBg} {T.body}">
	<Nav />
	{@render children()}
</div>
