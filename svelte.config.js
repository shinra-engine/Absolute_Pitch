import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	preprocess: vitePreprocess(),
	compilerOptions: { runes: true },
	kit: {
		adapter: adapter({ fallback: '404.html' }),
		// Served at https://shinramage.github.io/Absolute_Pitch/ (dev uses the same path).
		paths: { base: '/Absolute_Pitch' }
	}
};

export default config;
