/**
 * Short UI sounds synthesized with Web Audio: no files to download, works offline.
 * Every call is best effort: if audio is unavailable the app stays silent.
 */
let context: AudioContext | null = null;

function audio(): AudioContext | null {
  try {
    context ??= new AudioContext();
    if (context.state === "suspended") void context.resume();
    return context;
  } catch {
    return null;
  }
}

type Note = { freq: number; at: number; length: number; type?: OscillatorType; gain?: number };

function play(notes: Note[]) {
  const ctx = audio();
  if (!ctx) return;
  const start = ctx.currentTime + 0.01;
  for (const { freq, at, length, type = "triangle", gain = 0.18 } of notes) {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start + at);
    env.gain.setValueAtTime(0, start + at);
    env.gain.linearRampToValueAtTime(gain, start + at + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, start + at + length);
    osc.connect(env).connect(ctx.destination);
    osc.start(start + at);
    osc.stop(start + at + length + 0.02);
  }
}

/** Rises a semitone per combo step so streaks feel like they build up. */
export function correct(combo = 0) {
  const lift = 2 ** (Math.min(combo, 6) / 12);
  play([
    { freq: 784 * lift, at: 0, length: 0.12 },
    { freq: 1175 * lift, at: 0.08, length: 0.22 },
  ]);
}

export function wrong() {
  play([
    { freq: 233, at: 0, length: 0.16, type: "sine", gain: 0.2 },
    { freq: 196, at: 0.11, length: 0.24, type: "sine", gain: 0.2 },
  ]);
}

export function tap() {
  play([{ freq: 660, at: 0, length: 0.05, type: "square", gain: 0.04 }]);
}

export function complete() {
  const arpeggio = [523, 659, 784, 1047].map((freq, i) => ({ freq, at: i * 0.09, length: 0.3 }));
  play([
    ...arpeggio,
    { freq: 1319, at: 0.36, length: 0.7, gain: 0.14 },
    { freq: 1568, at: 0.36, length: 0.7, type: "sine", gain: 0.1 },
  ]);
}
