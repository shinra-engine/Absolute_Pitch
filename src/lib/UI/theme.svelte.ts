// Centralised colour tokens for light/dark mode. Components use `{T.token}` only.
import { view } from '$lib/stores/view.svelte';

export interface ThemeTokens {
	// Backgrounds
	pageBg: string;
	cardBg: string;
	button: string;
	navActive: string;
	navIdle: string;

	// Text
	heading: string;
	body: string;
	muted: string;
	faint: string;
	accent: string;
	error: string;
	drumChip: string;
	activeRing: string;

	// Borders
	border: string;
	rowBorder: string;

	// Slider
	track: string;
	trackFill: string;
	wall: string;
	wallActive: string;
	thumb: string;
	focus: string;

	// SVG attribute colours (plain CSS colours, not classes)
	svgGuide: string;
	svgLine: string;
	svgDotStroke: string;
	svgLabel: string;
	svgHint: string;
	/** Staff lines, stems and text of the engraved score. */
	staffInk: string;
}

export const theme = {
	light: {
		pageBg: 'bg-neutral-100',
		cardBg: 'bg-white shadow-sm',
		button: 'bg-neutral-200 hover:bg-neutral-300 text-neutral-800',
		navActive: 'bg-neutral-900 text-white',
		navIdle: 'bg-white text-neutral-700 hover:bg-neutral-200',
		heading: 'text-neutral-900',
		body: 'text-neutral-800',
		muted: 'text-neutral-600',
		faint: 'text-neutral-500',
		accent: 'text-fuchsia-700',
		error: 'text-red-700',
		drumChip: 'bg-neutral-300 text-neutral-800',
		activeRing: 'ring-2 ring-neutral-900',
		border: 'border-neutral-300',
		rowBorder: 'border-neutral-200',
		track: 'bg-neutral-300',
		trackFill: 'bg-neutral-500',
		wall: 'bg-neutral-900',
		wallActive: 'bg-sky-600',
		thumb: 'bg-sky-600 border-white',
		focus: 'focus-visible:ring-sky-400',
		svgGuide: '#d4d4d4',
		svgLine: '#a3a3a3',
		svgDotStroke: '#404040',
		svgLabel: '#262626',
		svgHint: '#525252',
		staffInk: '#111111'
	},
	dark: {
		pageBg: 'bg-neutral-900',
		cardBg: 'bg-neutral-800',
		button: 'bg-neutral-700 hover:bg-neutral-600 text-neutral-100',
		navActive: 'bg-white text-neutral-900',
		navIdle: 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700',
		heading: 'text-neutral-50',
		body: 'text-neutral-200',
		muted: 'text-neutral-400',
		faint: 'text-neutral-500',
		accent: 'text-fuchsia-300',
		error: 'text-red-300',
		drumChip: 'bg-neutral-600 text-neutral-100',
		activeRing: 'ring-2 ring-white',
		border: 'border-neutral-600',
		rowBorder: 'border-neutral-700',
		track: 'bg-neutral-600',
		trackFill: 'bg-neutral-400',
		wall: 'bg-neutral-100',
		wallActive: 'bg-sky-400',
		thumb: 'bg-sky-400 border-neutral-900',
		focus: 'focus-visible:ring-sky-300',
		svgGuide: '#525252',
		svgLine: '#737373',
		svgDotStroke: '#e5e5e5',
		svgLabel: '#f5f5f5',
		svgHint: '#a3a3a3',
		staffInk: '#e5e5e5'
	}
} as const satisfies Record<'light' | 'dark', ThemeTokens>;

/** Reactive dark-mode flag. */
export const isDark = {
	get value() {
		return view.darkMode;
	}
};

/** Reactive current theme tokens: `{T.cardBg}` in templates. */
export const T: ThemeTokens = new Proxy({} as ThemeTokens, {
	get(_target, prop: string) {
		const tokens = view.darkMode ? theme.dark : theme.light;
		return tokens[prop as keyof ThemeTokens];
	}
});
