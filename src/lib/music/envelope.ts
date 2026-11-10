/**
 * A song's loudness/beat curve for the halo animations, worked out once in the browser from the audio file:
 * decoded to mono at a low sample rate (cheap on phones), then 20 values per second in 0–1 that rise with
 * loudness and jump on beats (energy above the last second's average). The playing <audio> is never routed
 * through Web Audio, so playback, lock-screen controls and background audio stay exactly as they were.
 */

export const ENVELOPE_RATE = 20;
const DECODE_RATE = 8000;

const cache = new Map<string, Promise<Float32Array | null>>();

export function getEnvelope(trackId: string, url: string): Promise<Float32Array | null> {
  let job = cache.get(trackId);
  if (!job) {
    job = build(url).catch(() => null);
    cache.set(trackId, job);
  }
  return job;
}

async function build(url: string): Promise<Float32Array | null> {
  if (typeof window === "undefined" || typeof OfflineAudioContext === "undefined") return null;
  const res = await fetch(url);
  if (!res.ok) return null;
  const data = await res.arrayBuffer();
  const ctx = new OfflineAudioContext(1, 1, DECODE_RATE);
  const buffer = await ctx.decodeAudioData(data);
  const samples = buffer.getChannelData(0);
  const win = Math.floor(buffer.sampleRate / ENVELOPE_RATE);
  const n = Math.floor(samples.length / win);
  if (n < 4) return null;

  const rms = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let sum = 0;
    for (let j = i * win, end = j + win; j < end; j++) sum += samples[j] * samples[j];
    rms[i] = Math.sqrt(sum / win);
  }

  const sorted = Float32Array.from(rms).sort();
  const p95 = sorted[Math.floor(n * 0.95)] || 1;
  const out = new Float32Array(n);
  let avg = rms[0];
  for (let i = 0; i < n; i++) {
    avg += (rms[i] - avg) / ENVELOPE_RATE; // ~1 s moving average
    const level = Math.min(1, rms[i] / p95);
    const onset = Math.max(0, Math.min(1, (rms[i] - avg) / (p95 * 0.35)));
    out[i] = Math.min(1, level * 0.5 + onset * 0.6);
  }
  return out;
}

/** The curve's value at `time` (seconds), interpolated. */
export function envelopeAt(env: Float32Array, time: number): number {
  const x = time * ENVELOPE_RATE;
  const i = Math.floor(x);
  if (i < 0 || i >= env.length - 1) return 0;
  return env[i] + (env[i + 1] - env[i]) * (x - i);
}
