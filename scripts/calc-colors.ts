// Run: docker compose run --rm frontend npm run calc [-- --shift <semitones>]
import { bestShift, fitForShift, MAX_SHIFT, MIN_SHIFT } from '../src/lib/utils/color/equalize';
import { anchorWavelengthNm, rawVisibleOctave } from '../src/lib/utils/color/pitch';

const f1 = (x: number) => x.toFixed(1);
const f3 = (x: number) => x.toFixed(3);
const out: string[] = [];

// 0. Original data: pure spectral hue of each raw wavelength, no wrap.
const raw = rawVisibleOctave();
out.push('#### Original data', '');
out.push('| Note | Sound (Hz) | Light (THz) | Colour band | OKLCH hue (°) | Δhue (°) |');
out.push('|---|---:|---:|---|---:|---:|');
raw.forEach((r, k) => {
	const d = k ? f1((((r.hue - raw[k - 1].hue) % 360) + 360) % 360) : '—';
	out.push(
		`| ${r.note} | ${f3(r.soundHz)} | ${f3(r.lightHz / 1e12)} | ${r.band} | ${f1(r.hue)} | ${d} |`
	);
});

// 1 + 2. Light shift, then hue shift to an evenly spaced wheel.
const i = process.argv.indexOf('--shift');
const best = bestShift();
const shift = i >= 0 ? Number(process.argv[i + 1]) : best.shift;
const fit = fitForShift(shift);

out.push('', '#### Light shift + hue shift', '');
out.push(
	`Light shift ${shift.toFixed(3)} semitones (${(shift * 100).toFixed(1)} cents), red end ${f1(anchorWavelengthNm(shift))} nm. ` +
		`Wheel θ = ${f1(fit.theta)}°. Loss Σδ² = ${fit.loss.toFixed(0)} deg², RMS ${f1(fit.rms)}°, max |δ| ${f1(fit.max)}°.`,
	''
);
out.push(
	'| Note | Original hue (°) | 1. After light shift (°) | 2. Equal hue (°) | Hue shift δ (°) |'
);
out.push('|---|---:|---:|---:|---:|');
const rows = [...fit.hues, fit.hues[0]];
rows.forEach((h, k) => {
	const j = k % 12;
	out.push(
		`| ${raw[k].note} | ${f1(raw[k].hue)} | ${f1(h)} | ${f1(fit.targets[j])} | ${f1(fit.deltas[j])} |`
	);
});

// Loss for other light shifts, to show the minimum.
out.push('', '#### Loss by light shift', '');
out.push('| Light shift (semitones) | Red end (nm) | RMS δ (°) | max \\|δ\\| (°) |');
out.push('|---:|---:|---:|---:|');
const scan = [MIN_SHIFT, 0, 0.5, 1, best.shift, 1.5, 2, 2.5, MAX_SHIFT];
for (const s of scan) {
	const f = fitForShift(s);
	const mark = s === best.shift ? ' **(best)**' : '';
	out.push(`| ${f3(s)}${mark} | ${f1(anchorWavelengthNm(s))} | ${f1(f.rms)} | ${f1(f.max)} |`);
}

console.log(out.join('\n'));
