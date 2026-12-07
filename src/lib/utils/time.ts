/** Seconds as m:ss. */
export function clock(s: number): string {
	return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
}
