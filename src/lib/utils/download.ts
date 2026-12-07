// Saves a file through a temporary link. Browser only.

/** Offer `data` as a download named `name`. */
export function download(data: BlobPart, name: string, type: string) {
	const url = URL.createObjectURL(new Blob([data], { type }));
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
