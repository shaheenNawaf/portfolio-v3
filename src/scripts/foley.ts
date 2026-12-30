/*
 * Procedural foley recipes for the UI sound engine (ui-sound.ts).
 *
 * Every recipe is filtered noise plus damped partials, so cues sound like
 * wood, paper, air or bells rather than oscillator beeps. Each takes a rate
 * multiplier (pitch jitter, theme direction) and draws into `out`.
 * `level` evens out loudness between variants of the same cue, so switching
 * variants in the mixer doesn't also change the volume.
 */

export type CueName = "tick" | "tap" | "theme" | "found";
export type Recipe = (c: BaseAudioContext, out: AudioNode, t: number, rate: number) => void;
export type Variant = { level: number; synth: Recipe };

const NOISE = new WeakMap<BaseAudioContext, AudioBuffer>();
export const noiseBuffer = (c: BaseAudioContext) => {
  let b = NOISE.get(c);
  if (!b) {
    b = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    NOISE.set(c, b);
  }
  return b;
};

// Builds one cue's graph and disconnects every node once its last source ends.
const voice = (c: BaseAudioContext, out: AudioNode) => {
  const nodes: AudioNode[] = [out];
  let last: AudioScheduledSourceNode | null = null;
  let end = 0;
  const keep = <T extends AudioNode>(n: T): T => (nodes.push(n), n);
  const run = (s: AudioScheduledSourceNode, from: number, to: number, offset?: number) => {
    if (s instanceof AudioBufferSourceNode) s.start(from, offset);
    else s.start(from);
    s.stop(to);
    if (to >= end) (end = to), (last = s);
  };
  // Click-free envelope: ramps up from 0 and back down to 0, never jumps.
  const env = (t: number, peak: number, attack: number, decay: number) => {
    const g = keep(c.createGain());
    const p = g.gain;
    p.setValueAtTime(0, t);
    p.linearRampToValueAtTime(peak, t + attack);
    p.exponentialRampToValueAtTime(peak * 1e-3, t + attack + decay);
    p.linearRampToValueAtTime(0, t + attack + decay + 0.01);
    return g;
  };
  return {
    /** A filter chain, connected in order; returns [first, last]. */
    chain(...specs: [BiquadFilterType, number, number?][]) {
      const fs = specs.map(([type, hz, q = 0.707]) => {
        const f = keep(c.createBiquadFilter());
        f.type = type;
        f.frequency.value = hz;
        f.Q.value = q;
        return f;
      });
      fs.reduce((a, b) => (a.connect(b), b));
      return [fs[0], fs[fs.length - 1]] as const;
    },
    /** Enveloped white-noise burst. */
    burst(t: number, peak: number, attack: number, decay: number) {
      const g = env(t, peak, attack, decay);
      const s = keep(c.createBufferSource());
      s.buffer = noiseBuffer(c);
      s.connect(g);
      run(s, t, t + attack + decay + 0.012, Math.random() * 0.5);
      return g;
    },
    /** Enveloped sine partial, optionally gliding to `to` Hz over `glide` s. */
    tone(t: number, hz: number, peak: number, attack: number, decay: number, to?: number, glide = 0) {
      const g = env(t, peak, attack, decay);
      const o = keep(c.createOscillator());
      o.frequency.setValueAtTime(hz, t);
      if (to) o.frequency.exponentialRampToValueAtTime(to, t + glide);
      o.connect(g);
      run(o, t, t + attack + decay + 0.012);
      return g;
    },
    done() {
      if (last) last.onended = () => nodes.forEach((n) => n.disconnect());
    },
  };
};

/** Shorthand: build a voice, let `draw` fill it, then arm cleanup. */
const recipe =
  (draw: (v: ReturnType<typeof voice>, t: number, r: number, out: AudioNode) => void): Recipe =>
  (c, out, t, r) => {
    const v = voice(c, out);
    draw(v, t, r, out);
    v.done();
  };

// A struck note: fundamental, one overtone, and a soft mallet noise.
const strike = (
  v: ReturnType<typeof voice>,
  dest: AudioNode,
  t: number,
  hz: number,
  o: { decay: number; over: number; overGain: number; overDecay: number; mallet: number; attack?: number },
) => {
  const { decay, over, overGain, overDecay, mallet, attack = 0.006 } = o;
  v.tone(t, hz, 1, attack, decay).connect(dest);
  v.tone(t, hz * over, overGain, 0.004, overDecay).connect(dest);
  const [m, mEnd] = v.chain(["bandpass", hz * 3, 2]);
  v.burst(t, mallet, 0.001, 0.006).connect(m);
  mEnd.connect(dest);
};

// ------------------------------------------------------------------ hover

const tick = {
  /** Dry hollow wood, a muted bamboo knock around 620 Hz. */
  bamboo: recipe((v, t, r, out) => {
    const [lp] = v.chain(["lowpass", 1800]);
    lp.connect(out);
    const [k, kEnd] = v.chain(["bandpass", 620 * r, 10]);
    v.burst(t, 1.6, 0.0005, 0.004).connect(k);
    kEnd.connect(lp);
    v.tone(t, 640 * r, 0.45, 0.002, 0.05, 520 * r, 0.025).connect(lp);
  }),
  /** A fingertip on felt-covered wood: low, soft, almost no edge. */
  felt: recipe((v, t, r, out) => {
    const [lp] = v.chain(["lowpass", 1100]);
    lp.connect(out);
    const [k, kEnd] = v.chain(["lowpass", 700 * r]);
    v.burst(t, 1, 0.001, 0.008).connect(k);
    kEnd.connect(lp);
    v.tone(t, 430 * r, 0.5, 0.003, 0.07, 360 * r, 0.03).connect(lp);
  }),
  /** Two small stones touching: brighter and shorter, still dry. */
  pebble: recipe((v, t, r, out) => {
    const [lp] = v.chain(["lowpass", 2600]);
    lp.connect(out);
    const [k, kEnd] = v.chain(["bandpass", 1150 * r, 6]);
    v.burst(t, 1.4, 0.0003, 0.003).connect(k);
    kEnd.connect(lp);
    v.tone(t, 1180 * r, 0.3, 0.001, 0.025, 1020 * r, 0.012).connect(lp);
  }),
  /** A tiny puff of air, no pitch at all. */
  breath: recipe((v, t, r, out) => {
    const [bp, end] = v.chain(["bandpass", 900 * r, 0.9], ["lowpass", 1600]);
    v.burst(t, 1, 0.004, 0.04).connect(bp);
    end.connect(out);
  }),
  /** A cork knock: hollow, round and low. */
  cork: recipe((v, t, r, out) => {
    const [lp] = v.chain(["lowpass", 1400]);
    lp.connect(out);
    const [k, kEnd] = v.chain(["bandpass", 380 * r, 6]);
    v.burst(t, 1.4, 0.0005, 0.004).connect(k);
    kEnd.connect(lp);
    v.tone(t, 400 * r, 0.5, 0.002, 0.035, 300 * r, 0.02).connect(lp);
  }),
  /** A fingertip brushing fabric: a soft, toneless swish. */
  thread: recipe((v, t, r, out) => {
    const [hp, end] = v.chain(["highpass", 2000 * r], ["bandpass", 3500 * r, 0.7], ["lowpass", 6000]);
    v.burst(t, 1, 0.006, 0.03).connect(hp);
    end.connect(out);
  }),
  /** A water droplet: a tiny rising plip. */
  drop: recipe((v, t, r, out) => {
    const [lp] = v.chain(["lowpass", 3000]);
    lp.connect(out);
    v.tone(t, 700 * r, 0.5, 0.002, 0.04, 1400 * r, 0.015).connect(lp);
    const [n, nEnd] = v.chain(["bandpass", 1200 * r, 3]);
    v.burst(t, 0.4, 0.0005, 0.003).connect(n);
    nEnd.connect(lp);
  }),
  /** A fingernail on a small ceramic cup. */
  ceramic: recipe((v, t, r, out) => {
    const [lp] = v.chain(["lowpass", 4000]);
    lp.connect(out);
    strike(v, lp, t, 2100 * r, { decay: 0.08, over: 2.7, overGain: 0.2, overDecay: 0.03, mallet: 0.4, attack: 0.001 });
  }),
} satisfies Record<string, Recipe>;

// ------------------------------------------------------------------ click

const tap = {
  /** Dry matte keycap: a soft snap with a short woody body. */
  keycap: recipe((v, t, r, out) => {
    const [lp] = v.chain(["lowpass", 4500]);
    lp.connect(out);
    const [s, sEnd] = v.chain(["bandpass", 1950 * r, 4]);
    v.burst(t, 1.4, 0.0004, 0.003).connect(s);
    sEnd.connect(lp);
    v.tone(t, 900 * r, 0.5, 0.001, 0.03, 780 * r, 0.03).connect(lp);
  }),
  /** A switch latch: a light press, then the catch 14 ms later. */
  latch: recipe((v, t, r, out) => {
    const [lp] = v.chain(["lowpass", 4500]);
    lp.connect(out);
    const [a, aEnd] = v.chain(["bandpass", 2600 * r, 3]);
    v.burst(t, 0.9, 0.0003, 0.002).connect(a);
    aEnd.connect(lp);
    const [b, bEnd] = v.chain(["bandpass", 1500 * r, 3]);
    v.burst(t + 0.014, 1.2, 0.0004, 0.003).connect(b);
    bEnd.connect(lp);
    v.tone(t + 0.014, 760 * r, 0.35, 0.001, 0.028, 680 * r, 0.02).connect(lp);
  }),
  /** A small woodblock: rounder and more resonant. */
  woodblock: recipe((v, t, r, out) => {
    const [lp] = v.chain(["lowpass", 3200]);
    lp.connect(out);
    const [k, kEnd] = v.chain(["bandpass", 1250 * r, 14]);
    v.burst(t, 1.4, 0.0004, 0.003).connect(k);
    kEnd.connect(lp);
    v.tone(t, 1150 * r, 0.45, 0.001, 0.045, 980 * r, 0.02).connect(lp);
  }),
  /** A paper snap: airy and toneless. */
  paper: recipe((v, t, r, out) => {
    const [hp, end] = v.chain(["highpass", 1400 * r], ["bandpass", 3000 * r, 0.8], ["lowpass", 6000]);
    v.burst(t, 1, 0.001, 0.018).connect(hp);
    end.connect(out);
  }),
  /** A ballpoint pen: two tight clicks. */
  pen: recipe((v, t, r, out) => {
    const [lp] = v.chain(["lowpass", 5500]);
    lp.connect(out);
    [
      [0, 3200, 1.3],
      [0.028, 2400, 1],
    ].forEach(([delay, hz, peak]) => {
      const [b, bEnd] = v.chain(["bandpass", hz * r, 5]);
      v.burst(t + delay, peak, 0.0003, 0.002).connect(b);
      bEnd.connect(lp);
    });
  }),
  /** A rubber stamp: a soft, low thud. */
  stamp: recipe((v, t, r, out) => {
    const [lp] = v.chain(["lowpass", 2000]);
    lp.connect(out);
    const [th, thEnd] = v.chain(["lowpass", 500 * r]);
    v.burst(t, 1.2, 0.001, 0.02).connect(th);
    thEnd.connect(lp);
    v.tone(t, 160 * r, 0.7, 0.002, 0.06, 120 * r, 0.03).connect(lp);
    const [sl, slEnd] = v.chain(["bandpass", 1500 * r, 1]);
    v.burst(t, 0.3, 0.001, 0.012).connect(sl);
    slEnd.connect(lp);
  }),
  /** A wooden clock's tock: lower and longer than the woodblock. */
  tock: recipe((v, t, r, out) => {
    const [lp] = v.chain(["lowpass", 2500]);
    lp.connect(out);
    const [k, kEnd] = v.chain(["bandpass", 900 * r, 16]);
    v.burst(t, 1.4, 0.0004, 0.003).connect(k);
    kEnd.connect(lp);
    v.tone(t, 850 * r, 0.4, 0.001, 0.06, 800 * r, 0.03).connect(lp);
  }),
  /** A soft bubble pop. */
  bubble: recipe((v, t, r, out) => {
    const [lp] = v.chain(["lowpass", 3000]);
    lp.connect(out);
    v.tone(t, 500 * r, 0.6, 0.002, 0.025, 1100 * r, 0.02).connect(lp);
    const [n, nEnd] = v.chain(["bandpass", 1800 * r, 2]);
    v.burst(t + 0.018, 0.3, 0.0005, 0.003).connect(n);
    nEnd.connect(lp);
  }),
} satisfies Record<string, Recipe>;

// ------------------------------------------------------------------ theme

const theme = {
  /** Muffled paper-wave of air with a faint high shimmer. */
  breeze: recipe((v, t, r, out) => {
    const [bp, end] = v.chain(["bandpass", 350 * r, 1.5], ["lowpass", 1400 * r]);
    const f = bp.frequency;
    f.setValueAtTime(350 * r, t);
    f.exponentialRampToValueAtTime(620 * r, t + 0.12);
    f.exponentialRampToValueAtTime(320 * r, t + 0.28);
    v.burst(t, 0.9, 0.09, 0.2).connect(bp);
    end.connect(out);
    // Soft detuned partials, staggered so they bloom rather than beep.
    [
      [3600, 0.02, 0],
      [4750, 0.013, 0.025],
      [6100, 0.008, 0.05],
    ].forEach(([hz, peak, delay]) => v.tone(t + delay, hz * r * (1 + (Math.random() - 0.5) * 0.008), peak, 0.03, 0.35).connect(out));
  }),
  /** A page turning: a swept rustle with a little paper crackle. */
  page: recipe((v, t, r, out) => {
    const [lp] = v.chain(["lowpass", 3500]);
    lp.connect(out);
    const [bp, bpEnd] = v.chain(["bandpass", 900 * r, 0.9]);
    const f = bp.frequency;
    f.setValueAtTime(900 * r, t);
    f.exponentialRampToValueAtTime(2200 * r, t + 0.1);
    f.exponentialRampToValueAtTime(1100 * r, t + 0.22);
    v.burst(t, 0.8, 0.06, 0.16).connect(bp);
    bpEnd.connect(lp);
    const [cr, crEnd] = v.chain(["bandpass", 2500 * r, 1.2]);
    [0.05, 0.11, 0.16].forEach((d, i) => v.burst(t + d, 0.5 - i * 0.1, 0.002, 0.02).connect(cr));
    crEnd.connect(lp);
  }),
  /** A lamp's pull-chain switch: a low thock, then a small click. */
  lamp: recipe((v, t, r, out) => {
    const [lp] = v.chain(["lowpass", 3500]);
    lp.connect(out);
    const [th, thEnd] = v.chain(["bandpass", 320 * r, 4]);
    v.burst(t, 1.2, 0.0005, 0.006).connect(th);
    thEnd.connect(lp);
    v.tone(t, 200 * r, 0.6, 0.002, 0.08, 150 * r, 0.04).connect(lp);
    const [cl, clEnd] = v.chain(["bandpass", 2100 * r, 3]);
    v.burst(t + 0.07, 0.9, 0.0003, 0.003).connect(cl);
    clEnd.connect(lp);
    v.tone(t + 0.07, 1300 * r, 0.15, 0.001, 0.02, 1100 * r, 0.015).connect(lp);
  }),
  /** Two soft wind-chime notes over a breath of air. */
  chimes: recipe((v, t, r, out) => {
    const [lp] = v.chain(["lowpass", 4000]);
    lp.connect(out);
    [1046.5, 1568].forEach((hz, i) =>
      strike(v, lp, t + i * 0.07, hz * r, { decay: 0.5, over: 2.76, overGain: 0.12, overDecay: 0.15, mallet: 0.3 }),
    );
    const [air, airEnd] = v.chain(["bandpass", 700 * r, 1]);
    v.burst(t, 0.25, 0.05, 0.25).connect(air);
    airEnd.connect(lp);
  }),
  /** Venetian blinds: a quick run of slat clicks, rising for light, falling for dark. */
  blinds: recipe((v, t, r, out) => {
    const [lp] = v.chain(["lowpass", 4500]);
    lp.connect(out);
    const step = r >= 1 ? 1.05 : 0.95;
    for (let i = 0; i < 6; i++) {
      const [b, bEnd] = v.chain(["bandpass", 2200 * r * step ** i, 4]);
      v.burst(t + i * 0.018, 1 - i * 0.12, 0.0003, 0.003).connect(b);
      bEnd.connect(lp);
    }
    const [sw, swEnd] = v.chain(["bandpass", 1200 * r, 0.8]);
    v.burst(t, 0.3, 0.03, 0.12).connect(sw);
    swEnd.connect(lp);
  }),
  /** Striking a match: a quick scratch, then a soft low whoomph. */
  match: recipe((v, t, r, out) => {
    const [lp] = v.chain(["lowpass", 4000]);
    lp.connect(out);
    const [sc, scEnd] = v.chain(["bandpass", 3000 * r, 1.2]);
    v.burst(t, 0.6, 0.005, 0.05).connect(sc);
    scEnd.connect(lp);
    const [wh, whEnd] = v.chain(["lowpass", 600 * r]);
    v.burst(t + 0.05, 1, 0.04, 0.3).connect(wh);
    whEnd.connect(lp);
  }),
  /** A small singing bowl, tapped once. */
  bowl: recipe((v, t, r, out) => {
    const [lp] = v.chain(["lowpass", 3000]);
    lp.connect(out);
    const hz = 520 * r;
    strike(v, lp, t, hz, { decay: 1.4, over: 2.7, overGain: 0.25, overDecay: 0.6, mallet: 0.3, attack: 0.008 });
    v.tone(t, hz * 1.006, 0.5, 0.008, 1.4).connect(lp); // slow beating, like a real bowl
  }),
  /** A drawer sliding shut: a soft run, then a muffled stop. */
  drawer: recipe((v, t, r, out) => {
    const [lp] = v.chain(["lowpass", 2500]);
    lp.connect(out);
    const [sl, slEnd] = v.chain(["bandpass", 900 * r, 2.5]);
    v.burst(t, 0.6, 0.12, 0.06).connect(sl);
    slEnd.connect(lp);
    const [st, stEnd] = v.chain(["bandpass", 260 * r, 3]);
    v.burst(t + 0.17, 1.4, 0.0005, 0.008).connect(st);
    stEnd.connect(lp);
    v.tone(t + 0.17, 170 * r, 0.5, 0.002, 0.07, 130 * r, 0.03).connect(lp);
  }),
} satisfies Record<string, Recipe>;

// -------------------------------------------------------------- discovery

const found = {
  /** Cozy two-note celesta, G#4 then C#5. */
  celesta: recipe((v, t, r, out) => {
    const [lp] = v.chain(["lowpass", 1600]);
    lp.connect(out);
    [415.3, 554.37].forEach((hz, i) =>
      strike(v, lp, t + i * 0.09, hz * r, { decay: 1, over: 2, overGain: 0.22, overDecay: 0.35, mallet: 0.5, attack: 0.012 }),
    );
  }),
  /** Three plucked kalimba tines rising: C#5, E5, G#5. */
  kalimba: recipe((v, t, r, out) => {
    const [lp] = v.chain(["lowpass", 2400]);
    lp.connect(out);
    [554.37, 659.25, 830.61].forEach((hz, i) =>
      strike(v, lp, t + i * 0.075, hz * r, { decay: 0.6, over: 3.01, overGain: 0.12, overDecay: 0.08, mallet: 0.4 }),
    );
  }),
  /** Two wooden marimba bars, D#4 then G#4. */
  marimba: recipe((v, t, r, out) => {
    const [lp] = v.chain(["lowpass", 2000]);
    lp.connect(out);
    [311.13, 415.3].forEach((hz, i) =>
      strike(v, lp, t + i * 0.09, hz * r, { decay: 0.45, over: 4, overGain: 0.2, overDecay: 0.08, mallet: 0.5 }),
    );
  }),
  /** A single soft tap on a glass, E6, with a long clear ring. */
  glass: recipe((v, t, r, out) => {
    const [lp] = v.chain(["lowpass", 5000]);
    lp.connect(out);
    const hz = 1318.5 * r;
    strike(v, lp, t, hz, { decay: 1.2, over: 2.32, overGain: 0.15, overDecay: 0.5, mallet: 0.2 });
    v.tone(t, hz * 4.25, 0.05, 0.003, 0.2).connect(lp);
  }),
  /** A music box: three small bright notes, C6, E6, G6. */
  musicbox: recipe((v, t, r, out) => {
    const [lp] = v.chain(["lowpass", 5000]);
    lp.connect(out);
    [1046.5, 1318.5, 1568].forEach((hz, i) =>
      strike(v, lp, t + i * 0.11, hz * r, { decay: 0.5, over: 3, overGain: 0.1, overDecay: 0.06, mallet: 0.15, attack: 0.002 }),
    );
  }),
  /** A quick harp run: G4, B4, D5, G5. */
  harp: recipe((v, t, r, out) => {
    const [lp] = v.chain(["lowpass", 2500]);
    lp.connect(out);
    [392, 493.88, 587.33, 784].forEach((hz, i) =>
      strike(v, lp, t + i * 0.045, hz * r, { decay: 0.7, over: 2, overGain: 0.25, overDecay: 0.2, mallet: 0.2, attack: 0.003 }),
    );
  }),
  /** One warm low bell, A4, with a long tail. */
  bell: recipe((v, t, r, out) => {
    const [lp] = v.chain(["lowpass", 2500]);
    lp.connect(out);
    const hz = 440 * r;
    strike(v, lp, t, hz, { decay: 1.6, over: 2.76, overGain: 0.3, overDecay: 0.5, mallet: 0.3, attack: 0.004 });
    v.tone(t, hz * 5.4, 0.06, 0.002, 0.25).connect(lp);
  }),
  /** Hollow bamboo wind chimes: C5, E5, G5. */
  woodchime: recipe((v, t, r, out) => {
    const [lp] = v.chain(["lowpass", 2200]);
    lp.connect(out);
    [523.25, 659.25, 783.99].forEach((hz, i) =>
      strike(v, lp, t + i * 0.06, hz * r, { decay: 0.25, over: 2.9, overGain: 0.2, overDecay: 0.06, mallet: 0.6, attack: 0.002 }),
    );
  }),
} satisfies Record<string, Recipe>;

// Levels from offline renders: each variant's loudest 30 ms window matches
// the first variant of its cue.
const LEVELS: Record<CueName, Record<string, number>> = {
  tick: { bamboo: 1, felt: 0.73, pebble: 2.16, breath: 2.64, cork: 1.04, thread: 1.05, drop: 0.98, ceramic: 0.34 },
  tap: { keycap: 1, latch: 1.46, woodblock: 0.89, paper: 1.66, pen: 6.97, stamp: 0.55, tock: 0.9, bubble: 0.86 },
  theme: { breeze: 1, page: 0.6, lamp: 0.38, chimes: 0.11, blinds: 1.75, match: 0.68, bowl: 0.07, drawer: 0.44 },
  found: { celesta: 1, kalimba: 1.12, marimba: 1.31, glass: 1.17, musicbox: 1.26, harp: 0.94, bell: 1.13, woodchime: 1.45 },
};

const withLevels = (name: CueName, recipes: Record<string, Recipe>) =>
  Object.fromEntries(
    Object.entries(recipes).map(([k, synth]) => [k, { level: LEVELS[name][k] ?? 1, synth }]),
  ) as Record<string, Variant>;

/** Every variant, by cue. The first one listed is each cue's fallback. */
export const VARIANTS: Record<CueName, Record<string, Variant>> = {
  tick: withLevels("tick", tick),
  tap: withLevels("tap", tap),
  theme: withLevels("theme", theme),
  found: withLevels("found", found),
};
