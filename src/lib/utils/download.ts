// Saves text as a file through a temporary link. Browser only.

/** Offer `text` as a download named `name`. */
export function downloadText(text: string, name: string, type: string) {
	const url = URL.createObjectURL(new Blob([text], { type }));
	const a = document.createElement('a');
	a.href = url;
	a.download = name;
	a.click();
	URL.revokeObjectURL(url);
}

/** A file name from a title: `Colour ensemble` → `colour-ensemble`. */
export function fileStem(title: string | null | undefined, fallback = 'score'): string {
	const stem = (title ?? '')
		.normalize('NFKD')
		.replace(/[^\p{L}\p{N}]+/gu, '-')
		.replace(/^-+|-+$/g, '')
		.toLowerCase();
	return stem || fallback;
}
