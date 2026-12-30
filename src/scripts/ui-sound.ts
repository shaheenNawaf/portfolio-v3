import { ready } from "./ready";
import { VARIANTS, noiseBuffer, type CueName } from "./foley";
import siteMix from "../data/sound-mix.json";

/*
 * UI sound engine: warm, matte, physical cues (wood, keycap, air, chime) in
 * place of digital beeps. Sound is opt-in, and the AudioContext is only
 * created or resumed after the visitor has interacted with the page.
 *
 * Which variant each cue uses, and how loud, lives in src/data/sound-mix.json.
 * Pick and tune them by ear at /lab/sound, then paste its output into that file.
 *
 * Using a recording instead: drop the file in public/snd/ and set that cue's
 * "variant" to its path, e.g. "/snd/tick.mp3". Samples are fetched and decoded
 * the first time sound starts; until one loads (or if it fails), the cue falls
 * back to its first recipe in foley.ts.
 */

export type { CueName };
export type CueOptions = {
  /** Extra pitch/speed multiplier on top of the cue's own jitter. */
  rate?: number;
  /** Extra gain multiplier on top of the cue's level. */
  gain?: number;
  /** Theme being switched to: light plays brighter, dark plays lower. */
  to?: "light" | "dark";
};
export type Mix = { master: number } & Record<CueName, { variant: string; level: number }>;

// Base level and pitch jitter for each kind of cue; the mix trims around these.
const CUES: Record<CueName, { gain: number; jitter: [number, number] }> = {
  tick: { gain: 0.35, jitter: [1.02, 1.12] },
  tap: { gain: 0.18, jitter: [0.94, 1.04] },
  theme: { gain: 1, jitter: [1, 1] },
  found: { gain: 0.25, jitter: [1, 1] },
};

export const SITE_MIX = siteMix as Mix;

// ----------------------------------------------------------------- engine

let enabled = false;
let mix: Mix = SITE_MIX;
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
const samples = new Map<string, AudioBuffer | null>();

const isFile = (variant: string) => variant.startsWith("/") || /^https?:/.test(variant);

const loadSamples = (c: AudioContext) => {
  for (const name of Object.keys(CUES) as CueName[]) {
    const url = mix[name]?.variant;
    if (!url || !isFile(url) || samples.has(url)) continue;
    samples.set(url, null);
    fetch(url)
      .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject(res.status)))
      .then((data) => c.decodeAudioData(data))
      .then((buf) => samples.set(url, buf))
      .catch(() => {});
  }
};

// Creates or resumes the context, but only once the page has had a user
// gesture, so browsers never block it or warn about autoplay.
const boot = (): AudioContext | null => {
  if (typeof AudioContext === "undefined") return null;
  if (!ctx) {
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return null;
    try {
      const c = new AudioContext({ latencyHint: "interactive" });
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 12;
      comp.ratio.value = 4;
      comp.attack.value = 0.003;
      comp.release.value = 0.15;
      master = c.createGain();
      master.gain.value = mix.master;
      master.connect(comp);
      comp.connect(c.destination);
      noiseBuffer(c);
      loadSamples(c);
      ctx = c;
    } catch {
      return null;
    }
  }
  if (ctx.state !== "running" && !document.hidden) ctx.resume().catch(() => {});
  return ctx;
};

const play = (name: CueName, variant: string, level: number, opts: CueOptions) => {
  const c = boot();
  if (!c || !master || c.state === "closed") return;
  try {
    const cue = CUES[name];
    const [lo, hi] = cue.jitter;
    const turn = opts.to === "light" ? 1.06 : opts.to === "dark" ? 0.86 : 1;
    const rate = (opts.rate ?? 1) * turn * (lo + Math.random() * (hi - lo));
    const t = c.currentTime + 0.003;
    const out = c.createGain();
    out.connect(master);
    const buf = isFile(variant) ? samples.get(variant) : null;
    if (buf) {
      out.gain.value = cue.gain * level * (opts.gain ?? 1);
      const s = c.createBufferSource();
      s.buffer = buf;
      s.playbackRate.value = rate;
      s.connect(out);
      s.onended = () => (s.disconnect(), out.disconnect());
      s.start(t);
      return;
    }
    const options = VARIANTS[name];
    const v = options[variant] ?? Object.values(options)[0];
    out.gain.value = cue.gain * v.level * level * (opts.gain ?? 1);
    v.synth(c, out, t, rate);
  } catch {}
};

/** Plays a cue if sound is on. Safe to call anywhere; it never throws. */
export const playCue = (name: CueName, opts: CueOptions = {}) => {
  if (!enabled || document.hidden) return;
  const m = mix[name];
  if (m) play(name, m.variant, m.level, opts);
};

/** Plays one variant now, even with sound off: for auditioning in the mixer. */
export const audition = (name: CueName, variant: string, level = 1, opts: CueOptions = {}) =>
  play(name, variant, level, opts);

/**
 * The live context and the master bus, for one-off effects richer than a cue
 * (the raider egg). Null while sound is off, the tab is hidden, or the page
 * has had no gesture yet. `force` skips the on/off check, for auditioning.
 */
export const audioBus = (force = false): { c: AudioContext; out: AudioNode } | null => {
  if ((!enabled && !force) || document.hidden) return null;
  const c = boot();
  return c && master && c.state !== "closed" ? { c, out: master } : null;
};

/** Swaps the live mix, e.g. while tuning at /lab/sound. */
export const setMix = (next: Mix) => {
  mix = next;
  if (master && ctx) master.gain.setTargetAtTime(next.master, ctx.currentTime, 0.02);
  if (ctx) loadSamples(ctx);
};

// ------------------------------------------------------------------ wiring

const TARGET =
  'a[href], button, summary, [role="button"], [role="tab"], [role="menuitem"], [data-ui-sound]';

const target = (node: EventTarget | null): Element | null => {
  const el = node instanceof Element ? node.closest(TARGET) : null;
  if (!el || el.getAttribute("data-ui-sound") === "none") return null;
  if (el.closest("[data-sound-toggle]") || el.matches(":disabled")) return null;
  return el;
};

// The last pressed control, so re-entering it right after (the theme's View
// Transition briefly takes the pointer away) doesn't tick again.
let pressed: { el: Element; at: number } | null = null;

const press = (node: EventTarget | null) => {
  const el = target(node);
  if (!el) return;
  pressed = { el, at: performance.now() };
  if (el.closest("[data-theme-toggle]")) {
    // Runs before the toggle's own handler, so the class is still the old theme.
    const dark = document.documentElement.classList.contains("dark");
    playCue("theme", { to: dark ? "light" : "dark" });
  } else playCue("tap");
};

const paint = (btn: HTMLElement) => {
  const on = btn.querySelector<HTMLElement>('[data-icon="on"]');
  const off = btn.querySelector<HTMLElement>('[data-icon="off"]');
  const label = btn.querySelector<HTMLElement>("[data-label]");
  on?.classList.toggle("hidden", !enabled);
  off?.classList.toggle("hidden", enabled);
  if (label) label.textContent = enabled ? "Sound on" : "Sound off";
  btn.setAttribute("aria-pressed", String(enabled));
  btn.setAttribute("aria-label", enabled ? "Mute interface sounds" : "Enable interface sounds");
};

const toggles = () => Array.from(document.querySelectorAll<HTMLElement>("[data-sound-toggle]"));

const init = () => {
  const btns = toggles();
  let muted = false;
  try {
    muted = localStorage.getItem("consent") === "all" && localStorage.getItem("sound") === "off";
  } catch {}
  // On by default (it still waits for a first gesture); a saved mute wins.
  // Pages without a toggle stay silent; the mixer page is always on.
  enabled = !!document.querySelector("[data-sound-lab]") || (btns.length > 0 && !muted);
  btns.forEach(paint);
};

ready(() => {
  init();
  document.addEventListener("astro:page-load", init);

  let hovered: Element | null = null;
  let lastTick = 0;
  document.addEventListener("pointerover", (e) => {
    if (e.pointerType === "touch") return;
    const el = target(e.target);
    if (el === hovered) return; // still inside the same control
    hovered = el;
    if (!el || !enabled || ctx?.state !== "running") return;
    const now = performance.now();
    if (now - lastTick < 80 || (pressed?.el === el && now - pressed.at < 800)) return;
    lastTick = now;
    playCue("tick");
  });
  document.addEventListener("pointerout", (e) => {
    const to = e.relatedTarget;
    if (hovered && !(to instanceof Node && hovered.contains(to))) hovered = null;
  });

  document.addEventListener("pointerdown", (e) => {
    if (!enabled || e.button > 0) return;
    press(e.target);
  });

  // Capture phase: runs before any control's own click handler.
  document.addEventListener(
    "click",
    (e) => {
      const toggle = (e.target as Element | null)?.closest?.<HTMLElement>("[data-sound-toggle]");
      if (toggle) {
        enabled = !enabled;
        try {
          if (localStorage.getItem("consent") === "all")
            localStorage.setItem("sound", enabled ? "on" : "off");
        } catch {}
        toggles().forEach(paint);
        if (enabled) playCue("tap");
        else ctx?.suspend().catch(() => {});
        return;
      }
      if (!enabled) return;
      boot(); // a click is a gesture every browser accepts, touch included
      if (e.detail === 0 && e.isTrusted) press(e.target); // keyboard activation
    },
    true,
  );

  document.addEventListener("visibilitychange", () => {
    if (!ctx) return;
    (document.hidden || !enabled ? ctx.suspend() : ctx.resume()).catch(() => {});
  });
});
