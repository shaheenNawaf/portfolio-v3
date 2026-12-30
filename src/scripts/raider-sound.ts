import { audioBus } from "./ui-sound";

/*
 * Sounds for the raider eggs, all synthesized here (no game audio).
 * The brief, from how Embark talks about ARC Raiders' sound:
 *  - grounded, recorded with a close mic and a far one: every sound here has
 *    a dry near layer plus a darker, later "far mic" copy (room()).
 *  - retro synths fed by odd organic sources (a detuned old piano, fruit wired
 *    to a synth): the homecoming chord is a slightly out-of-tune upright.
 *  - a field radio for Speranza: push-to-talk click, band-limited crackle
 *    under the words, a squelch tail and release click when it signs off.
 * Each takes an optional bus so /lab and tests can render it offline.
 */

export type Bus = { c: BaseAudioContext; out: AudioNode };
const bus = (b?: Bus | null): Bus | null => b ?? audioBus();

// Short helpers ---------------------------------------------------------------

const noises = new WeakMap<BaseAudioContext, AudioBuffer>();
const noise = (c: BaseAudioContext) => {
  let b = noises.get(c);
  if (!b) {
    b = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    noises.set(c, b);
  }
  return b;
};
const noiseSrc = (c: BaseAudioContext) => {
  const s = c.createBufferSource();
  s.buffer = noise(c);
  s.loop = true;
  return s;
};
const filter = (c: BaseAudioContext, type: BiquadFilterType, hz: number, q = 0.7, db = 0) => {
  const f = c.createBiquadFilter();
  f.type = type;
  f.frequency.value = hz;
  f.Q.value = q;
  f.gain.value = db;
  return f;
};
const gain = (c: BaseAudioContext, v = 1) => {
  const g = c.createGain();
  g.gain.value = v;
  return g;
};
/** Disconnects a sound's nodes once it has rung out. */
const later = (nodes: AudioNode[], secs: number) =>
  setTimeout(() => nodes.forEach((n) => { try { n.disconnect(); } catch {} }), secs * 1000 + 400);

/** Near + far: the dry sound, plus two darker, later copies like a distant mic. */
const room = (c: BaseAudioContext, out: AudioNode, far = 0.2) => {
  const inp = gain(c);
  const lp = filter(c, "lowpass", 1600);
  const d1 = c.createDelay(0.5);
  const d2 = c.createDelay(0.5);
  d1.delayTime.value = 0.041;
  d2.delayTime.value = 0.093;
  const g1 = gain(c, far);
  const g2 = gain(c, far * 0.45);
  inp.connect(out);
  inp.connect(lp);
  lp.connect(d1).connect(g1).connect(out);
  lp.connect(d2).connect(g2).connect(out);
  return { inp, nodes: [inp, lp, d1, d2, g1, g2] as AudioNode[] };
};

/** A field-radio speaker: narrow band with a honky middle. */
const radioBand = (c: BaseAudioContext) => {
  const hp = filter(c, "highpass", 340);
  const pk = filter(c, "peaking", 1650, 1.1, 5);
  const lp = filter(c, "lowpass", 2900);
  hp.connect(pk).connect(lp);
  return { inp: hp, out: lp, nodes: [hp, pk, lp] as AudioNode[] };
};

/** A tiny broadband tick, e.g. a push-to-talk switch. */
const click = (c: BaseAudioContext, to: AudioNode, at: number, level: number, hz = 2400) => {
  const s = noiseSrc(c);
  const f = filter(c, "bandpass", hz, 1.4);
  const g = gain(c, 0);
  g.gain.setValueAtTime(level, at);
  g.gain.exponentialRampToValueAtTime(0.0008, at + 0.006);
  s.connect(f).connect(g).connect(to);
  s.start(at, Math.random() * 0.5);
  s.stop(at + 0.02);
  return [s, f, g];
};

// Radio -------------------------------------------------------------------------

/** Static with crackle, rendered once for the length of the transmission. */
const crackle = (c: BaseAudioContext, secs: number) => {
  const sr = c.sampleRate;
  const n = Math.floor(sr * secs);
  const b = c.createBuffer(1, n, sr);
  const d = b.getChannelData(0);
  let pop = 0;
  for (let i = 0; i < n; i++) {
    const env = Math.min(1, i / (0.05 * sr), (n - i) / (0.12 * sr));
    let s = (Math.random() * 2 - 1) * 0.22;
    if (Math.random() < 22 / sr) pop = 0.6 + Math.random() * 0.4;
    if (pop > 0.01) {
      s += (Math.random() * 2 - 1) * pop;
      pop *= 0.982;
    }
    d[i] = s * env;
  }
  return b;
};

/** Keying up: switch click, a breath of squelch, then crackle under the words for `secs`. */
export const radioIn = (secs = 2, b?: Bus | null) => {
  const x = bus(b);
  if (!x) return;
  try {
    const { c, out } = x;
    const t = c.currentTime + 0.01;
    const sp = room(c, out, 0.16);
    const band = radioBand(c);
    band.out.connect(sp.inp);
    const nodes: AudioNode[] = [...sp.nodes, ...band.nodes];
    // The switch: a dry tick with a little body under it.
    nodes.push(...click(c, sp.inp, t, 0.5, 3200));
    const thump = c.createOscillator();
    const tg = gain(c, 0);
    thump.frequency.setValueAtTime(150, t);
    thump.frequency.exponentialRampToValueAtTime(70, t + 0.03);
    tg.gain.setValueAtTime(0.22, t);
    tg.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
    thump.connect(tg).connect(sp.inp);
    thump.start(t);
    thump.stop(t + 0.05);
    nodes.push(thump, tg);
    // Squelch opening: a short noise swell that sweeps up into the band.
    const sq = noiseSrc(c);
    const sf = filter(c, "bandpass", 900, 1.2);
    const sg = gain(c, 0);
    sf.frequency.setValueAtTime(900, t + 0.03);
    sf.frequency.exponentialRampToValueAtTime(2300, t + 0.12);
    sg.gain.setValueAtTime(0, t + 0.03);
    sg.gain.linearRampToValueAtTime(0.32, t + 0.05);
    sg.gain.exponentialRampToValueAtTime(0.01, t + 0.15);
    sq.connect(sf).connect(sg).connect(band.inp);
    sq.start(t + 0.03, Math.random() * 0.5);
    sq.stop(t + 0.17);
    nodes.push(sq, sf, sg);
    // The open channel: crackle with a slow flutter, quiet under the typing.
    const len = Math.min(Math.max(secs, 0.4), 9);
    const bed = c.createBufferSource();
    bed.buffer = crackle(c, len);
    const bg = gain(c, 0.075);
    const lfo = c.createOscillator();
    const depth = gain(c, 0.03);
    lfo.frequency.value = 5.3;
    lfo.connect(depth).connect(bg.gain);
    bed.connect(bg).connect(band.inp);
    bed.start(t + 0.1);
    lfo.start(t + 0.1);
    lfo.stop(t + 0.1 + len);
    nodes.push(bed, bg, lfo, depth);
    later(nodes, 0.2 + len);
  } catch {}
};

/** Signing off: a squelch tail that falls away, then the switch lets go. */
export const radioOut = (b?: Bus | null) => {
  const x = bus(b);
  if (!x) return;
  try {
    const { c, out } = x;
    const t = c.currentTime + 0.01;
    const sp = room(c, out, 0.14);
    const band = radioBand(c);
    band.out.connect(sp.inp);
    const s = noiseSrc(c);
    const f = filter(c, "bandpass", 2600, 1.4);
    const g = gain(c, 0);
    f.frequency.setValueAtTime(2600, t);
    f.frequency.exponentialRampToValueAtTime(650, t + 0.17);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.26, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.004, t + 0.18);
    s.connect(f).connect(g).connect(band.inp);
    s.start(t, Math.random() * 0.5);
    s.stop(t + 0.2);
    const nodes: AudioNode[] = [...sp.nodes, ...band.nodes, s, f, g];
    nodes.push(...click(c, sp.inp, t + 0.2, 0.32, 2600));
    later(nodes, 0.4);
  } catch {}
};

// Rubber duck ------------------------------------------------------------------

/**
 * A rubber-duck squeak: air forced through a reed. The pitch climbs while it's
 * squeezed ("squee"), breaks, then sags as it lets go ("-ak"). Nasal formants
 * and a little breath noise keep it from sounding like a synth beep.
 */
export const squeak = (pitch = 1, short = false, b?: Bus | null) => {
  const x = bus(b);
  if (!x) return;
  try {
    const { c, out } = x;
    const t = c.currentTime + 0.01;
    const p = pitch * (0.97 + Math.random() * 0.06);
    const a = short ? 0.08 : 0.12; // squeeze
    const brk = 0.022; // the break between the two halves
    const r = short ? 0 : 0.14; // release
    const end = t + a + (r ? brk + r : 0.03);

    const sp = room(c, out, 0.12);
    const hp = filter(c, "highpass", 520);
    const env = gain(c, 0);
    env.connect(hp).connect(sp.inp);
    const nodes: AudioNode[] = [...sp.nodes, hp, env];

    // Reed: a saw and a slightly detuned square, through three formants.
    const sum = gain(c);
    [[1250, 5, 1], [2650, 6, 0.55], [4300, 8, 0.2]].forEach(([hz, q, v]) => {
      const f = filter(c, "bandpass", hz * (0.9 + 0.1 * p), q);
      const g = gain(c, v);
      sum.connect(f).connect(g).connect(env);
      nodes.push(f, g);
    });
    const vib = c.createOscillator();
    const vibAmt = gain(c, 22 * p);
    vib.frequency.value = 26;
    vib.connect(vibAmt);
    const oscs = [c.createOscillator(), c.createOscillator()];
    oscs[0].type = "sawtooth";
    oscs[1].type = "square";
    oscs[1].detune.value = 9;
    const mix = [gain(c, 1), gain(c, 0.35)];
    oscs.forEach((o, i) => {
      const fr = o.frequency;
      fr.setValueAtTime(760 * p, t);
      fr.exponentialRampToValueAtTime(1500 * p, t + a * 0.75);
      if (r) {
        fr.setValueAtTime(1380 * p, t + a + brk);
        fr.exponentialRampToValueAtTime(820 * p, end);
      }
      vibAmt.connect(fr);
      o.connect(mix[i]).connect(sum);
      o.start(t);
      o.stop(end + 0.02);
    });
    vib.start(t);
    vib.stop(end + 0.02);
    nodes.push(sum, vib, vibAmt, ...oscs, ...mix);

    // Breath through the reed.
    const n = noiseSrc(c);
    const nf = filter(c, "bandpass", 3300, 1.2);
    const ng = gain(c, 0.16);
    n.connect(nf).connect(ng).connect(env);
    n.start(t, Math.random() * 0.5);
    n.stop(end + 0.02);
    nodes.push(n, nf, ng);

    const e = env.gain;
    e.setValueAtTime(0, t);
    e.linearRampToValueAtTime(0.3, t + 0.012);
    e.linearRampToValueAtTime(0.26, t + a);
    if (r) {
      e.linearRampToValueAtTime(0.04, t + a + brk * 0.5);
      e.linearRampToValueAtTime(0.19, t + a + brk + 0.014);
      e.exponentialRampToValueAtTime(0.001, end);
    } else e.exponentialRampToValueAtTime(0.001, end);
    later(nodes, end - t + 0.2);
  } catch {}
};

/** Grabbing loot: a quick plastic/cloth swipe, then a small two-note "secured". */
export const pickup = (b?: Bus | null) => {
  const x = bus(b);
  if (!x) return;
  try {
    const { c, out } = x;
    const t = c.currentTime + 0.01;
    const sp = room(c, out, 0.22);
    const s = noiseSrc(c);
    const f = filter(c, "bandpass", 700, 1.6);
    const g = gain(c, 0);
    f.frequency.setValueAtTime(700, t);
    f.frequency.exponentialRampToValueAtTime(3600, t + 0.07);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.15, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.002, t + 0.09);
    s.connect(f).connect(g).connect(sp.inp);
    s.start(t, Math.random() * 0.5);
    s.stop(t + 0.1);
    const nodes: AudioNode[] = [...sp.nodes, s, f, g];
    [[0.08, 1046.5], [0.15, 1568]].forEach(([dt, hz]) => {
      const o = c.createOscillator();
      const og = gain(c, 0);
      const at = t + dt;
      o.type = "triangle";
      o.frequency.value = hz;
      og.gain.setValueAtTime(0, at);
      og.gain.linearRampToValueAtTime(0.09, at + 0.006);
      og.gain.exponentialRampToValueAtTime(0.001, at + 0.16);
      o.connect(og).connect(sp.inp);
      o.start(at);
      o.stop(at + 0.18);
      nodes.push(o, og);
    });
    later(nodes, 0.4);
  } catch {}
};

// Emote wheel ------------------------------------------------------------------

/** One detent of a mechanical dial: a ringing tick with a small body. */
export const detent = (bright = 1, b?: Bus | null) => {
  const x = bus(b);
  if (!x) return;
  try {
    const { c, out } = x;
    const t = c.currentTime + 0.005;
    const s = noiseSrc(c);
    const ring = filter(c, "bandpass", 2900 * bright, 14);
    const body = filter(c, "bandpass", 210, 5);
    const g = gain(c, 0);
    const gb = gain(c, 0);
    g.gain.setValueAtTime(1.8, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.004);
    s.connect(g);
    g.connect(ring).connect(out);
    g.connect(body).connect(gb).connect(out);
    gb.gain.value = 3;
    s.start(t, Math.random() * 0.5);
    s.stop(t + 0.06);
    later([s, ring, body, g, gb], 0.1);
  } catch {}
};

/** The wheel spins up: three quick detents, falling slightly. */
export const wheelOpen = (b?: Bus | null) => {
  [0, 34, 68].forEach((ms, i) => setTimeout(() => detent(1.15 - i * 0.1, b), ms));
};

/** A choice locks in: a latch, then a soft low clunk. */
export const wheelPick = (b?: Bus | null) => {
  detent(0.8, b);
  const x = bus(b);
  if (!x) return;
  try {
    const { c, out } = x;
    const t = c.currentTime + 0.04;
    const sp = room(c, out, 0.2);
    const o = c.createOscillator();
    const g = gain(c, 0);
    o.frequency.setValueAtTime(190, t);
    o.frequency.exponentialRampToValueAtTime(95, t + 0.06);
    g.gain.setValueAtTime(0.3, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    o.connect(g).connect(sp.inp);
    o.start(t);
    o.stop(t + 0.1);
    later([...sp.nodes, o, g], 0.3);
  } catch {}
};

// Home ---------------------------------------------------------------------------

/**
 * Home: two notes on an old upright that's drifted out of tune. Each note is a
 * pair of slightly detuned "strings" with stretched overtones and a felt thud.
 */
export const homeChord = (b?: Bus | null) => {
  const x = bus(b);
  if (!x) return;
  try {
    const { c, out } = x;
    const t = c.currentTime + 0.02;
    const sp = room(c, out, 0.35);
    const lp = filter(c, "lowpass", 3400);
    lp.connect(sp.inp);
    const nodes: AudioNode[] = [...sp.nodes, lp];
    // A low fifth then a sixth above it, rolled like a hand on the keys.
    [[0, 220, 0.11], [0.07, 329.6, 0.08], [0.15, 554.4, 0.055]].forEach(([dt, hz, lvl]) => {
      const at = t + dt;
      for (let k = 1; k <= 5; k++) {
        const fk = hz * k * Math.sqrt(1 + 0.0004 * k * k); // stretched partials
        const decay = 2.4 / k ** 0.7;
        [-1, 1].forEach((side) => {
          const o = c.createOscillator();
          const g = gain(c, 0);
          o.frequency.value = fk;
          o.detune.value = side * (4 + Math.random() * 3); // two strings, slightly apart
          const peak = (lvl / k ** 1.2) * 0.42;
          g.gain.setValueAtTime(0, at);
          g.gain.linearRampToValueAtTime(peak, at + 0.004);
          g.gain.exponentialRampToValueAtTime(0.0005, at + decay);
          o.connect(g).connect(lp);
          o.start(at);
          o.stop(at + decay + 0.05);
          nodes.push(o, g);
        });
      }
      // The hammer's felt.
      nodes.push(...click(c, lp, at, lvl * 0.5, 900));
    });
    later(nodes, 2.8);
  } catch {}
};
