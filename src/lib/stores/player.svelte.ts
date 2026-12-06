// Plays a whole score: one sampled instrument per part, every note scheduled
// on one AudioContext clock so the parts sound together.

import { DrumMachine, Soundfont } from 'smplr';
import { drumSound, soundfontName } from '$lib/utils/score/gm';
import type { Schedule, Score } from '$lib/utils/score/scores';

type Instrument = ReturnType<typeof Soundfont> | ReturnType<typeof DrumMachine>;

export interface PartMix {
	muted: boolean;
	solo: boolean;
	/** 0–127, smplr's volume scale. */
	volume: number;
}

const DEFAULT_VOLUME = 100;

/** Which parts sound: soloed ones if any are soloed, else the unmuted ones. */
export function audible(mix: PartMix[]): boolean[] {
	const anySolo = mix.some((m) => m.solo);
	return mix.map((m) => (anySolo ? m.solo : !m.muted));
}

class ScorePlayer {
	playing = $state(false);
	loading = $state(false);
	error = $state('');
	/** Playback position in seconds. */
	now = $state(0);
	mix: PartMix[] = $state([]);

	#ctx: AudioContext | null = null;
	/** Per part, keyed by its sound so a changed instrument reloads. */
	#instruments: { key: string; inst: Instrument }[] = [];
	#t0 = 0;
	#from = 0;
	#end = 0;
	#frame = 0;

	/** Keep one mix entry per part when the score changes. */
	syncParts(count: number) {
		if (this.mix.length === count) return;
		this.mix = Array.from(
			{ length: count },
			(_, i) => this.mix[i] ?? { muted: false, solo: false, volume: DEFAULT_VOLUME }
		);
	}

	async #load(score: Score) {
		this.#ctx ??= new AudioContext();
		const ctx = this.#ctx;
		const next = score.parts.map((p, i) => {
			const key = p.instrument.percussion ? 'drums' : `gm:${p.instrument.program}`;
			const old = this.#instruments[i];
			if (old?.key === key) return old;
			const inst: Instrument = p.instrument.percussion
				? DrumMachine(ctx, { instrument: 'TR-808' })
				: Soundfont(ctx, { kit: 'FluidR3_GM', instrument: soundfontName(p.instrument.program) });
			return { key, inst };
		});
		this.#instruments = next;
		await Promise.all(next.map((n) => n.inst.ready));
	}

	/** Apply mute/solo/volume to the loaded instruments (works while playing). */
	applyMix() {
		const on = audible(this.mix);
		this.#instruments.forEach(({ inst }, i) => {
			inst.output.volume = on[i] ? (this.mix[i]?.volume ?? DEFAULT_VOLUME) : 0;
		});
	}

	async play(score: Score, timeline: Schedule, from = 0) {
		this.stop();
		this.error = '';
		this.loading = true;
		try {
			await this.#load(score);
		} catch (e) {
			this.error = `Could not load instruments: ${e}`;
			return;
		} finally {
			this.loading = false;
		}
		const ctx = this.#ctx!;
		await ctx.resume();
		this.applyMix();
		// A short lead-in so the first notes are not clipped.
		this.#t0 = ctx.currentTime + 0.1;
		this.#from = from;
		this.#end = timeline.duration;
		for (const n of timeline.notes) {
			if (n.start + n.dur <= from) continue;
			const { inst } = this.#instruments[n.part];
			const start = Math.max(n.start, from);
			inst.start({
				note: score.parts[n.part].instrument.percussion ? drumSound(n.midi) : n.midi,
				time: this.#t0 + start - from,
				duration: n.start + n.dur - start,
				velocity: n.velocity
			});
		}
		this.playing = true;
		this.now = from;
		const tick = () => {
			this.now = ctx.currentTime - this.#t0 + this.#from;
			if (this.now >= this.#end + 0.5) {
				this.stop();
				this.now = 0;
				return;
			}
			this.#frame = requestAnimationFrame(tick);
		};
		this.#frame = requestAnimationFrame(tick);
	}

	stop() {
		// Also called from onDestroy during prerender, where there is no rAF.
		if (this.#frame) cancelAnimationFrame(this.#frame);
		this.#frame = 0;
		for (const { inst } of this.#instruments) inst.stop();
		this.playing = false;
	}
}

export const player = new ScorePlayer();
