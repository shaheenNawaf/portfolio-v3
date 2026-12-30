import "../styles/raider-egg.css";
import { ready } from "./ready";
import { playCue } from "./ui-sound";
import { radioIn, radioOut, squeak, pickup, detent, wheelOpen, wheelPick, homeChord } from "./raider-sound";
import siteEgg from "../data/raider-egg.json";

/*
 * Small, hidden nods to ARC Raiders, in the spirit of the Portal egg (portal.ts):
 * a hidden trigger, a short scene, a voice on the radio, then it packs away.
 * Original props and lines; no game art, logos, audio or dialogue.
 *  - friendly: rest the pointer on the photo (long-press on touch): "Don't shoot!"
 *  - wheel:    press G (the game's emote key on PC): a four-way emote wheel.
 *  - away:     leave the tab and its title asks you not to leave them topside.
 *  - console:  a short greeting in DevTools, with a hint.
 *  - duck:     a rubber duck in the footer: ducks tumble down the screen and the
 *              radio has opinions (a common trinket, and a debugging partner).
 * Sounds are synthesized in raider-sound.ts. Switches live in
 * src/data/raider-egg.json; try them at /lab/egg.
 */

export type EggConfig = {
  friendly: { on: boolean; text: string };
  wheel: { on: boolean };
  away: { on: boolean; text: string };
  console: { on: boolean };
  duck: { on: boolean };
};
export const SITE_EGG = siteEgg as EggConfig;

let cfg: EggConfig = SITE_EGG;
const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
// The site scales the page with CSS zoom on <html>, so positions read from the
// viewport (pointer events, getBoundingClientRect) are divided by it when set.
const zoom = () => parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
const typing = (t: EventTarget | null) => !!(t as HTMLElement | null)?.closest?.("input, textarea, select, [contenteditable]");

// ------------------------------------------------------------- tooltip

let tip: HTMLElement | null = null;
let tipTimer = 0;

/** A one-off tooltip above `x, y` (viewport px, as from getBoundingClientRect), in the site's tooltip style. */
export const showTip = (html: string, x: number, y: number, ms = 2400) => {
  tip?.remove();
  clearTimeout(tipTimer);
  const t = (tip = document.createElement("div"));
  t.className = "re-tip";
  t.setAttribute("role", "status");
  t.innerHTML = html;
  t.style.left = t.style.top = "0px";
  document.body.append(t);
  // Measure where (0, 0) lands, then offset from there: this holds under the
  // page zoom, and the tip stays with its anchor if the page scrolls.
  const o = t.getBoundingClientRect();
  const z = zoom();
  const vx = Math.min(Math.max(8, x - o.width / 2), innerWidth - o.width - 8);
  const vy = y - o.height - 8 < 8 ? y + 14 : y - o.height - 8;
  t.style.left = `${(vx - o.left) / z}px`;
  t.style.top = `${(vy - o.top) / z}px`;
  requestAnimationFrame(() => t.classList.add("is-in"));
  tipTimer = window.setTimeout(() => {
    t.classList.remove("is-in");
    setTimeout(() => t.remove(), 200);
    if (tip === t) tip = null;
  }, ms);
};
const tipAbove = (el: Element, html: string, ms?: number) => {
  const r = el.getBoundingClientRect();
  showTip(html, r.left + r.width / 2, r.top, ms);
};

// --------------------------------------------------------------- radio

let radioEl: HTMLElement | null = null;
let radioTimers: number[] = [];

/** The Speranza radio: types a line at the top of the screen, then fades. */
export const radio = (text: string, who = "Speranza radio") => {
  radioTimers.forEach(clearTimeout);
  radioTimers = [];
  radioEl?.remove();
  const r = (radioEl = document.createElement("div"));
  r.className = "re-radio";
  r.setAttribute("role", "status");
  r.innerHTML = `<div class="re-radio-who"><i aria-hidden="true"></i>${esc(who)}</div><div class="re-radio-line"></div>`;
  document.body.append(r);
  const line = r.querySelector<HTMLElement>(".re-radio-line")!;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  radioIn(calm ? 1 : (220 + text.length * 28) / 1000);
  if (calm) line.textContent = text;
  else [...text].forEach((ch, i) => radioTimers.push(window.setTimeout(() => (line.textContent += ch), 220 + i * 28)));
  const hold = (calm ? 0 : 220 + text.length * 28) + 3600;
  radioTimers.push(
    window.setTimeout(() => {
      r.classList.add("is-out");
      radioOut();
      radioTimers.push(window.setTimeout(() => r.remove(), 400));
    }, hold),
  );
};
const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];

// --------------------------------------------------------------- ducks

const DUCK = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#f3c13a" d="M9.5 4.5a3.5 3.5 0 0 1 3.4 4.3c-.1.5.3 1 .8 1h.3c2.6 0 5.4-1.4 6.6-2.6.4-.4 1-.1 1 .4C21.6 13.4 18 18 12.4 18H8.6C5 18 2.6 15.6 3 12.8c.2-1.4 1.1-2.5 2.4-3.1.5-.2.7-.7.6-1.2a3.5 3.5 0 0 1 3.5-4Z"/><path d="M5.7 7.2 3 7.8c-.4.1-.5.6-.2.9l1.6 1.2" fill="#e8892b"/><circle cx="9.4" cy="7.3" r=".9" fill="#1c1a17"/><path d="M12 13.2c1.6.6 3.6.4 5.2-.6" fill="none" stroke="#d9a21f" stroke-width="1.1" stroke-linecap="round"/></svg>`;

const DUCK_LINES = [
  "Raider, that's a rubber duck. Sell value: one coin. Sentimental value: off the charts.",
  "Logged one rubber duck. Shaheen swears it's fixed more bugs than any debugger.",
  "Topside report: zero ARC sighted, one duck recovered. Solid haul.",
];
const CATCH_LINES = [
  "Easy. It squeaks, it doesn't shoot.",
  "Duck secured. Please stop juggling the loot.",
  "That's another one. Are you running a pond up there?",
  "Careful, that one's a collector's item. Probably.",
];

let ducks: HTMLElement[] = [];
const clearDucks = () => {
  ducks.forEach((d) => d.remove());
  ducks = [];
};

/** A handful of ducks tumble down the screen a few times, then pack away. */
const rainDucks = () => {
  if (ducks.length || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const lanes = [18, 34, 50, 66, 82];
  lanes.forEach((left, i) => {
    const d = document.createElement("button");
    d.type = "button";
    d.className = "re-fall";
    d.dataset.uiSound = "none";
    d.setAttribute("aria-label", "A falling rubber duck");
    d.style.left = `${left + (Math.random() * 6 - 3)}%`;
    d.style.animationDelay = `${i * 0.35 + Math.random() * 0.3}s`;
    d.style.animationDuration = `${2.1 + Math.random() * 0.6}s`;
    d.style.setProperty("--spin", `${(Math.random() < 0.5 ? -1 : 1) * (200 + Math.random() * 220)}deg`);
    d.innerHTML = DUCK;
    d.addEventListener("click", (e) => {
      e.stopPropagation();
      squeak(1.3, true);
      pickup();
      d.classList.add("is-caught");
      radio(pick(CATCH_LINES));
      setTimeout(() => d.remove(), 300);
    });
    d.addEventListener("animationend", (e) => {
      if (e.animationName !== "re-tumble") return;
      d.remove();
      ducks = ducks.filter((x) => x !== d);
    });
    document.body.append(d);
    ducks.push(d);
  });
};

// ------------------------------------------------------------ friendly

/** "Don't shoot!" above the avatar. */
export const sayFriendly = (el = document.getElementById("avatar-egg")) => {
  if (!el) return;
  tipAbove(el, esc(cfg.friendly.text || "Don't shoot! I'm friendly."));
  playCue("tick", { rate: 1.2 });
};

const wireFriendly = () => {
  const avatar = document.getElementById("avatar-egg");
  if (!avatar) return;
  let hold = 0;
  let spoke = false;
  const cancel = () => clearTimeout(hold);
  const arm = (ms: number) => {
    cancel();
    spoke = false;
    hold = window.setTimeout(() => {
      if (!cfg.friendly.on) return;
      spoke = true;
      sayFriendly(avatar);
    }, ms);
  };
  avatar.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && arm(1100));
  avatar.addEventListener("pointerdown", (e) => e.pointerType !== "mouse" && arm(550));
  ["pointerleave", "pointerup", "pointercancel"].forEach((t) => avatar.addEventListener(t, cancel));
  // A long-press ends in a click; don't let it also toggle the sunglasses.
  document.addEventListener(
    "click",
    (e) => {
      if (spoke && avatar.contains(e.target as Node)) {
        spoke = false;
        e.stopPropagation();
      }
    },
    true,
  );
};

// --------------------------------------------------------------- wheel

const OPTIONS: { label: string; run: (x: number, y: number) => void }[] = [
  {
    label: "Don't shoot",
    run: () => radio(pick(["Copy, friendly. Weapons down.", "Easy, easy. Nobody's shooting anybody today.", "Heard you. Lowering my rifle, slowly."]), "Raider nearby"),
  },
  {
    label: "Wanna team up?",
    run: () => {
      radio("Squad request received. Routing you to Shaheen's frequency…");
      setTimeout(() => {
        const contact = document.getElementById("contact");
        if (contact) contact.scrollIntoView({ behavior: "smooth", block: "center" });
        else location.href = "/#contact";
      }, 900);
    },
  },
  { label: "Thank you", run: () => radio(pick(["Anytime. Watch the rooftops.", "Don't mention it. Stay loud on comms."]), "Raider nearby") },
  { label: "Sorry", run: () => radio(pick(["All good. Happens to the best of us.", "Apology accepted. You're buying the next round."]), "Raider nearby") },
];

let wheel: HTMLElement | null = null;
let pointer = { x: innerWidth / 2, y: innerHeight / 2 };
let picked = -1;

const closeWheel = () => {
  if (!wheel) return;
  const w = wheel;
  wheel = null;
  w.classList.remove("is-in");
  setTimeout(() => w.remove(), 150);
};

const choose = (i: number, x: number, y: number) => {
  closeWheel();
  if (i < 0) return;
  wheelPick();
  OPTIONS[i].run(x, y);
};

/** Opens the emote wheel at `x, y` (defaults to the last pointer position). */
export const openWheel = (x = pointer.x, y = pointer.y) => {
  closeWheel();
  const edge = 120 * zoom();
  x = Math.min(Math.max(edge, x), innerWidth - edge);
  y = Math.min(Math.max(edge, y), innerHeight - edge);
  const w = (wheel = document.createElement("div"));
  w.className = "re-wheel";
  w.setAttribute("role", "menu");
  w.setAttribute("aria-label", "Emotes");
  w.style.left = `${x / zoom()}px`;
  w.style.top = `${y / zoom()}px`;
  w.innerHTML =
    `<span class="re-hub" aria-hidden="true">G</span>` +
    OPTIONS.map((o, i) => `<button type="button" role="menuitem" class="re-opt" data-dir="${i}" data-ui-sound="none">${o.label}</button>`).join("");
  document.body.append(w);
  picked = -1;
  w.querySelectorAll<HTMLButtonElement>(".re-opt").forEach((b, i) => b.addEventListener("click", () => choose(i, x, y - 20)));
  w.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeWheel();
    const dir = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 }[e.key];
    if (dir !== undefined) (e.preventDefault(), w.querySelectorAll<HTMLElement>(".re-opt")[dir].focus());
  });
  requestAnimationFrame(() => w.classList.add("is-in"));
  wheelOpen();
  return { x, y };
};

/** While G is held, the pointer's direction from the centre picks an option. */
const aim = (cx: number, cy: number) => {
  if (!wheel) return;
  const dx = pointer.x - cx;
  const dy = pointer.y - cy;
  const next = Math.hypot(dx, dy) < 22 ? -1 : Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0;
  if (next === picked) return;
  picked = next;
  wheel.querySelectorAll(".re-opt").forEach((b, i) => b.classList.toggle("is-on", i === picked));
  if (picked >= 0) detent(1 + picked * 0.06);
};

const wireWheel = () => {
  let held: { x: number; y: number; at: number } | null = null;
  addEventListener("pointermove", (e) => {
    pointer = { x: e.clientX, y: e.clientY };
    if (held) aim(held.x, held.y);
  }, { passive: true });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape") return closeWheel();
    if (!cfg.wheel.on || e.repeat || e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return;
    if (e.key !== "g" && e.key !== "G") return;
    const at = openWheel();
    held = { ...at, at: performance.now() };
  });
  addEventListener("keyup", (e) => {
    if ((e.key !== "g" && e.key !== "G") || !held) return;
    const h = held;
    held = null;
    // Held and flicked: pick on release, like the game. A quick tap leaves it
    // open for clicking or the arrow keys.
    if (picked >= 0) choose(picked, h.x, h.y - 20);
    else if (performance.now() - h.at > 450) closeWheel();
    else wheel?.querySelector<HTMLElement>(".re-opt")?.focus({ preventScroll: true });
  });
  addEventListener("pointerdown", (e) => wheel && !wheel.contains(e.target as Node) && closeWheel());
  addEventListener("scroll", () => !held && closeWheel(), { passive: true });
};

// ---------------------------------------------------------------- away

const wireAway = () => {
  let real = document.title;
  let left = 0;
  document.addEventListener("visibilitychange", () => {
    if (!cfg.away.on) return;
    if (document.hidden) {
      real = document.title;
      left = Date.now();
      document.title = cfg.away.text || "Don't leave me topside, raider";
      return;
    }
    document.title = real;
    const s = Math.round((Date.now() - left) / 1000);
    if (left && s >= 15) {
      const t = s < 60 ? `${s} seconds` : s < 3600 ? `${Math.round(s / 60)} min` : "a long while";
      setTimeout(homeChord, 300);
      setTimeout(() => radio(`Welcome back, raider. You were topside for ${t}. Your stash is exactly how you left it.`), 1100);
    }
    left = 0;
  });
};

// ------------------------------------------------------------- console

export const greetConsole = () => {
  const big = "font: 600 13px/1.6 ui-monospace, monospace;";
  const dim = "font: 12px/1.6 ui-monospace, monospace; color: #8a8a8a;";
  const d = new Date();
  const launch = d.getMonth() === 9 && d.getDate() === 30;
  console.log(
    `%cHang in there, raider.\n%c${launch ? "Happy launch anniversary, Topside's been busy since 2025.\n" : ""}You found the console. Built by hand, no templates.\nTry pressing G somewhere on the page.`,
    big,
    dim,
  );
};

// ---------------------------------------------------------------- duck

export const squeakDuck = (el = document.querySelector<HTMLElement>("[data-raider-duck]")) => {
  if (!el) return;
  squeak();
  el.classList.remove("is-squeak");
  void el.offsetWidth;
  el.classList.add("is-squeak");
  tipAbove(el, "Rubber Duck · common trinket<small>Also my debugging partner.</small>", 2800);
  radio(pick(DUCK_LINES));
  rainDucks();
};

const syncDuck = () =>
  document.querySelectorAll<HTMLElement>("[data-raider-duck]").forEach((b) => (b.hidden = !cfg.duck.on));

// --------------------------------------------------------------- wiring

/** Swaps the live switches, e.g. while trying them at /lab/egg. */
export const configure = (next: EggConfig) => {
  cfg = next;
  syncDuck();
};

ready(() => {
  syncDuck();
  document.querySelectorAll<HTMLElement>("[data-raider-duck]").forEach((b) => b.addEventListener("click", () => squeakDuck(b)));
  wireFriendly();
  wireWheel();
  wireAway();
  if (cfg.console.on) greetConsole();
  addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    clearDucks();
    radioEl?.remove();
  });
});
