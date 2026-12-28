// What he does besides the moods: waking up, a spell on the name, coding, the pets running by, reading
// and idling. All of them are clips traced from video (meClips/), played by mePuppet.ts. Each one fills a single GSAP timeline and starts and
// ends lined up with the portrait, so MeSVG.astro can swap it back in.
import { gsap } from "gsap";
import { BG, linesAt, make, readClip, tipAt, type Clip, type Pt, type Puppet } from "./mePuppet";
import codeClipUrl from "./meClips/code.json?url";
import happyClipUrl from "./meClips/happy.json?url";
import idleClipUrl from "./meClips/idle.json?url";
import petsClipUrl from "./meClips/pets.json?url";
import readClipUrl from "./meClips/read.json?url";
import wakeClipUrl from "./meClips/wake.json?url";
import wandClipUrl from "./meClips/wand.json?url";

export type ActName = "wake" | "wand" | "code" | "pets" | "read" | "idle";
export type Mouth = "grin" | "oh" | "flat";
type El = SVGGraphicsElement;
type Stage = {
  tl: gsap.core.Timeline;
  puppet: Puppet;
  el: Record<string, El>;
  mouth: (t: number, kind: Mouth) => void;
  browFlash: (t: number, amt?: number) => void;
  glint: (t: number) => void;
  /** Runs every frame, while the act is on. */
  tick: (fn: () => void) => void;
  /** Adds something to the head; removed with the other props when the act ends. */
  onHead: (el: El) => El;
  groundClip: string;
  /** Runs when the act is over, also when it is cut short. */
  onEnd: (fn: () => void) => void;
  /** Where the pen that drew him stopped. */
  pen: Pt;
};

const NECK = "50 50";
const rand = gsap.utils.random;
const n2 = (v: number) => Math.round(v * 100) / 100;

// ---------------- shared moves ----------------
const brows = ({ tl, el }: Stage, t: number, y: number, d = 0.2) =>
  tl.to([el.browL, el.browR], { y, duration: d, ease: "back.out(2)" }, t);

type Bit = { x: number; y: number; r: number; k: number; o: number };
/** A prop driven by a plain object, so tweens can blend position, spin and scale freely. */
function prop(k: Stage, parent: Element, from: Partial<Bit> = {}) {
  const g = make("g", parent);
  const b: Bit = { x: 0, y: 0, r: 0, k: 1, o: 1, ...from };
  k.tick(() => {
    g.setAttribute(
      "transform",
      `translate(${n2(b.x)} ${n2(b.y)}) rotate(${n2(b.r)}) scale(${n2(b.k)})`,
    );
    g.setAttribute("opacity", String(n2(b.o)));
  });
  g.setAttribute("opacity", String(b.o));
  return { g, b };
}

/** Line-drawn bit that pops out, drifts and fades. */
function floater(k: Stage, d: string, t: number, dur: number, from: Pt, to: Pt, size: number) {
  const { g, b } = prop(k, k.puppet.layers.world, {
    x: from[0],
    y: from[1],
    k: 0.2,
    o: 0,
    r: rand(-14, 14),
  });
  make("path", g, { d, "stroke-width": n2(1 / size) });
  k.tl
    .to(b, { o: 1, duration: 0.08 }, t)
    .to(b, { k: size, duration: 0.3, ease: "back.out(2.5)" }, t)
    .to(b, { x: to[0], duration: dur, ease: "power2.out" }, t)
    .to(b, { y: to[1], duration: dur, ease: "power1.out" }, t)
    .to(b, { r: rand(-18, 18), duration: dur, ease: "sine.inOut" }, t)
    .to(b, { o: 0, duration: dur * 0.35, ease: "power1.in" }, t + dur * 0.65);
}
const ring = (r: number) => `M${-r} 0a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z`;
// ---------------- code ----------------
const GLYPHS = [
  "M-4-3L-8 0L-4 3M4-3L8 0L4 3M1.6-4.4L-1.6 4.4", // </>
  "M-2.4-4.4C-5-4.4-3.4-.6-5.6 0C-3.4 .6-5 4.4-2.4 4.4M2.4-4.4C5-4.4 3.4-.6 5.6 0C3.4 .6 5 4.4 2.4 4.4", // { }
  "M-5.4-1.4H-.6M-5.4 1.4H-.6M1.4-3L5.6 0L1.4 3", // =>
  "M-2.6-4C-4.6-1.4-4.6 1.4-2.6 4M2.6-4C4.6-1.4 4.6 1.4 2.6 4", // ( )
  "M-2.4-4L-3.4 4M2.8-4L1.8 4M-5-1.5H4.6M-5.4 1.5H4.2", // #
  "M0-2.2V-2M0 1.4C.6 2.6 0 3.8-1 4.4", // ;
];
const LENSES =
  "M40.6 24.3C40.2 26.4 41 30.6 46.6 29.8C52.2 29 52.2 24.1 51.6 21.8L51.1 20.8C50.9 19.8 49.7 17.8 46.1 17.8C42.5 17.8 40.9 21.1 40.6 22.8Z" +
  "M55.6 21.8C58 29.8 63.6 27.4 66.1 25.3L66 21L63.6 17.3C58.8 15.7 56.6 18.6 56.1 20.3Z";

/** Traced from a video (meClips/), too heavy to ship with the page: fetched when he first settles. */
const CLIP_URLS: Record<ActName, string> = {
  code: codeClipUrl,
  pets: happyClipUrl,
  idle: idleClipUrl,
  wake: wakeClipUrl,
  wand: wandClipUrl,
  read: readClipUrl,
};
export const CLIPS: Partial<Record<ActName, Clip>> = {};
/** Run cycles: `n` frames long, feet at y 0. `f`: page-coloured outline of each frame. */
type Pet = Pick<Clip, "s"> & { n: number; f: string[] };
type PetName = "yorkie" | "slim" | "cat" | "siamese" | "tuxedo";
let PETS: Record<PetName, Pet>;
async function fetchJson(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}
/** Offline or blocked: a clip that failed this often is left alone for the rest of the visit. */
const MAX_TRIES = 3;
const failed: Partial<Record<ActName, number>> = {};
export async function loadClip(name: ActName) {
  if (CLIPS[name]) return;
  if ((failed[name] ?? 0) >= MAX_TRIES) throw new Error(`${name} clip unavailable`);
  const [clip, pets] = await Promise.all([
    fetchJson(CLIP_URLS[name]),
    name === "pets" && fetchJson(petsClipUrl),
  ]).catch((e) => {
    failed[name] = (failed[name] ?? 0) + 1;
    throw e;
  });
  if (CLIPS[name]) return; // asked for twice
  if (pets) {
    PETS = pets;
    Object.values(PETS).forEach(readClip);
  }
  CLIPS[name] = readClip(clip);
}

const FPS = 24;
/** Puts a clip on the timeline: each call plays it from one video frame to another, returns when it is done. */
function reel({ tl, puppet, tick }: Stage, clip: Clip) {
  const at = { frame: clip.h[0][0] };
  tick(() => puppet.film(clip, at.frame));
  return (t: number, from: number, to: number, fps = FPS) => {
    const duration = Math.abs(to - from) / fps;
    tl.fromTo(
      at,
      { frame: from },
      { frame: to, duration, ease: "none", immediateRender: false },
      t,
    );
    return t + duration;
  };
}

function code(k: Stage) {
  const { tl, puppet, el } = k;
  const run = reel(k, CLIPS.code!);
  const START = 9; // he barely moves until then
  const LAP = 111; // laptop open, hands on the keys
  const into = (frame: number) => (frame - START) / FPS;

  const go = run(0, START, LAP);
  brows(k, 0.1, -1);
  k.glint(into(34));
  k.browFlash(into(34), 0.6);
  brows(k, into(52), 0);

  // code scrolling in his glasses
  const lens = k.onHead(make("g", el.head, { opacity: 0, stroke: "#FFFDF0", "stroke-width": 0.9 }));
  const mask = make("clipPath", lens, { id: `${k.groundClip}-lens` });
  make("path", mask, { d: LENSES });
  const clipped = make("g", lens, { "clip-path": `url(#${k.groundClip}-lens)` });
  const rows = make("g", clipped);
  let d = "";
  for (let i = 0; i < 44; i++)
    for (const x of [42, 57]) {
      const from = x + [0, 1.6, 3, 1.6][i % 4];
      d += `M${from} ${17 + i * 2.3}h${n2(rand(1.6, 5))}`;
    }
  make("path", rows, { d });
  tl.to(lens, { attr: { opacity: 1 }, duration: 0.2 }, into(104));
  tl.fromTo(rows, { y: 4 }, { y: -78, duration: 5, ease: "power1.in" }, into(104));

  // typing, and a bit more of it than the video has
  k.mouth(go, "flat");
  brows(k, go, 0.6);
  let t = run(go, LAP, 176);
  t = run(t, 176, 158);
  const enter = run(t, 158, 176);
  brows(k, go + 1.3, -0.8);
  brows(k, go + 1.8, 0.7);
  for (let i = 0; i < 11; i++) {
    // two lanes on each side of him, clear of his arms and the laptop
    const x = [-11, 122, -19, 131][i % 4];
    floater(
      k,
      GLYPHS[i % GLYPHS.length],
      go + 0.2 + i * 0.3,
      1.5,
      [x, 72],
      [x, -6],
      rand(0.9, 1.1),
    );
  }

  // finger up... and Enter
  const SETTLED = 205;
  const calm = run(enter, 176, SETTLED);
  brows(k, enter, -1.6);
  k.mouth(enter, "oh");
  const hit = enter + (199 - 176) / FPS;
  brows(k, hit + 0.1, 0);
  tl.to(lens, { attr: { opacity: 0 }, duration: 0.15 }, hit + 0.1);
  k.mouth(hit + 0.12, "grin");
  k.glint(hit + 0.35);
  k.browFlash(hit + 0.35, 1);
  const ok = prop(k, puppet.layers.world, { x: 92, y: 96, k: 0, o: 0 });
  make("path", ok.g, { d: ring(10), fill: BG });
  const tick = make("path", ok.g, {
    d: "M-4.6 .4L-1.2 3.8L5-3.4",
    pathLength: 1,
    "stroke-dasharray": "1 2",
    "stroke-dashoffset": 1,
    "stroke-width": 1.6,
  });
  tl.set(ok.b, { o: 1 }, hit + 0.02)
    .to(ok.b, { x: 112, y: 40, duration: 0.5, ease: "power3.out" }, hit + 0.02)
    .to(ok.b, { k: 1.15, duration: 0.5, ease: "back.out(2.4)" }, hit + 0.02)
    .to(tick, { attr: { "stroke-dashoffset": 0 }, duration: 0.25, ease: "power2.out" }, hit + 0.3)
    .to(ok.b, { y: 32, o: 0, duration: 0.35, ease: "power2.in" }, hit + 1.05);

  // lid shut, up on his feet and the laptop back where it came from. 221 is the same drawing as LAP.
  const out = run(calm, SETTLED, 221, 13);
  const end = run(out, LAP, START, 30);
  tl.to({}, { duration: 0.01 }, end + 0.05);
}

// ---------------- in between ----------------
/** Hands in his pockets, a look around, a scratch of the head, a shrug. */
function idle(k: Stage) {
  const { tl, el } = k;
  const START = 9;
  const at = (frame: number) => (frame - START) / FPS;
  const end = reel(k, CLIPS.idle!)(0, START, 219);
  k.browFlash(at(52), 0.7);
  k.glint(at(66));
  // scratching
  k.mouth(at(99), "flat");
  tl.to(el.browL, { y: -1.4, duration: 0.2, ease: "back.out(2)" }, at(103));
  tl.to(el.browR, { y: 0.5, duration: 0.2 }, at(103));
  // no idea
  k.mouth(at(155), "grin");
  brows(k, at(158), -1.6);
  brows(k, at(182), 0, 0.35);
  tl.to({}, { duration: 0.01 }, end + 0.05);
}

// ---------------- pets ----------------
/** One run each, left to right. `at`: when it passes him, `v`: drawing units per second, `stride`:
 *  ground its feet cover in one cycle (measured in the drawings, so they do not slide). */
const HERD: {
  name: PetName;
  at: number;
  v: number;
  stride: number;
  size: number;
  behind?: boolean;
}[] = [
  { name: "yorkie", at: 1.75, v: 165, stride: 298, size: 0.137 },
  { name: "siamese", at: 2.45, v: 148, stride: 149, size: 0.103, behind: true },
  { name: "cat", at: 3.25, v: 140, stride: 301, size: 0.103, behind: true },
  { name: "slim", at: 3.35, v: 235, stride: 615, size: 0.112 }, // overtakes the cat
  { name: "tuxedo", at: 4.9, v: 172, stride: 350, size: 0.112 }, // wait for me
];
function pets(k: Stage) {
  const { tl, puppet, el } = k;
  const { world, worldBack } = puppet.layers;
  const clip = CLIPS.pets!;
  const run = reel(k, clip);
  const [START, LAST] = [clip.h[0][0], clip.h[clip.h.length - 1][0]];
  const AWAY = 18; // looking the other way

  // the real edges of the page, a pet's length further out
  const m = (world as SVGGraphicsElement).getScreenCTM()!;
  const CX = 58;
  const left = -m.e / m.a - 50;
  const right = (document.documentElement.clientWidth - m.e) / m.a + 50;
  // on a wide page they need longer to reach him, and he looks away for longer
  const wait = Math.max(0, ...HERD.map((p) => (CX - left) / p.v - p.at));
  const at = (frame: number) => (frame - START) / FPS + (frame > AWAY ? wait : 0);

  const now = { t: 0, look: 0 };
  const herd = HERD.map((pet, i) => {
    const g = make("g", pet.behind ? worldBack : world, {
      display: "none",
      "stroke-width": n2(1 / pet.size),
    });
    const back = make("path", g, { fill: BG, stroke: "none" });
    const line = make("path", g);
    return () => {
      const t = now.t - wait - pet.at;
      const x = CX + pet.v * t + 9 * Math.sin(1.9 * t + i * 2); // speeds up and eases off a little
      const seen = x > left && x < right;
      g.setAttribute("display", seen ? "inline" : "none");
      if (seen) {
        const { n, f } = PETS[pet.name];
        const frame = gsap.utils.wrap(0, n, (x / (pet.stride * pet.size)) * n);
        g.setAttribute(
          "transform",
          `translate(${n2(x)} ${pet.behind ? 166 : 171.5}) scale(${pet.size})`,
        );
        back.setAttribute("d", f[Math.round(frame) % n]);
        line.setAttribute("d", linesAt(PETS[pet.name], frame));
      }
      return x;
    };
  });
  k.tick(() => {
    const xs = herd.map((move) => move());
    // his head follows the pack across
    const pack = xs.reduce((sum, x) => sum + Math.tanh((x - CX) / 90), 0) / xs.length;
    const look = pack * now.look;
    gsap.set(el.headTilt, { rotation: look * 6, x: look * 1.5, svgOrigin: NECK });
  });

  run(0, START, AWAY);
  const end = run(at(AWAY) + wait, AWAY, LAST);
  const gone = wait + Math.max(...HERD.map((p) => p.at + (right - CX + 9) / p.v));
  const last = Math.max(end, gone);
  tl.to(now, { t: last, duration: last, ease: "none" }, 0);
  tl.to(now, { look: 1, duration: 0.35, ease: "sine.inOut" }, at(24));
  tl.to(now, { look: 0, duration: 0.6, ease: "sine.inOut" }, end - 0.6);

  // laughing all the way
  k.browFlash(at(24), 0.8);
  brows(k, at(27), -1.6);
  tl.to(
    el.mouthAct,
    {
      scaleY: 1.22,
      scaleX: 1.05,
      svgOrigin: "55 35",
      duration: 0.12,
      repeat: 39,
      yoyo: true,
      ease: "sine.inOut",
    },
    at(29),
  );
  k.glint(at(37));
  brows(k, end - 0.7, 0, 0.35);
  tl.to(el.headTilt, { rotation: 0, y: 0, svgOrigin: NECK, duration: 0.01 }, last);
}

// ---------------- magic ----------------
const LIGHT = "#FFFDF0";
const FAIRY = "#FF7DBE";
const STAR = "M0-3Q.4-.4 3 0Q.4 .4 0 3Q-.4 .4-3 0Q-.4-.4 0-3Z";
type Speck = {
  t: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  size: number;
};
/** Sparkles: each one twinkles, sinks a little and goes out. Returns the function that lights one. */
function dust({ tl, puppet, tick }: Stage) {
  const lit: { el: El; s: Speck }[] = [];
  tick(() => {
    const now = tl.time();
    for (const { el, s } of lit) {
      const age = (now - s.t) / s.life;
      const on = age >= 0 && age < 1;
      el.setAttribute("display", on ? "inline" : "none");
      if (!on) continue;
      const x = s.x + s.vx * age;
      const y = s.y + s.vy * age + 7 * age * age;
      const k = s.size * Math.sin(Math.PI * Math.sqrt(age)) * (0.8 + 0.2 * Math.sin(age * 25));
      el.setAttribute("transform", `translate(${n2(x)} ${n2(y)}) scale(${n2(Math.max(0, k))})`);
    }
  });
  const light = (s: Speck) =>
    lit.push({
      el: make("path", puppet.layers.world, {
        d: STAR,
        fill: LIGHT,
        stroke: "none",
        display: "none",
      }),
      s,
    });
  const burst = (t: number, [x, y]: Pt, n: number, reach: number) => {
    for (let i = 0; i < n; i++) {
      const a = ((i + rand(-0.3, 0.3)) / n) * Math.PI * 2;
      const r = reach * rand(0.6, 1);
      light({
        t,
        x,
        y,
        vx: Math.cos(a) * r,
        vy: Math.sin(a) * r,
        life: rand(0.5, 0.9),
        size: rand(0.6, 1.2),
      });
    }
  };
  return { light, burst };
}
/** Smooth way through [time, x, y] stops. */
function flight(stops: [number, number, number][]) {
  const slope = (i: number, j: 1 | 2) => {
    const a = stops[Math.max(0, i - 1)];
    const b = stops[Math.min(stops.length - 1, i + 1)];
    return (b[j] - a[j]) / (b[0] - a[0]);
  };
  return (t: number): Pt => {
    let i = stops.findIndex((s) => s[0] > t) - 1;
    if (i === -1) return [stops[0][1], stops[0][2]];
    if (i < 0) i = stops.length - 2;
    const [a, b] = [stops[i], stops[i + 1]];
    const d = b[0] - a[0];
    const u = Math.min(1, (t - a[0]) / d);
    const at = (j: 1 | 2) =>
      (1 + 2 * u) * (1 - u) ** 2 * a[j] +
      u * (1 - u) ** 2 * d * slope(i, j) +
      u * u * (3 - 2 * u) * b[j] +
      u * u * (u - 1) * d * slope(i + 1, j);
    return [at(1), at(2)];
  };
}
// ---------------- waking up ----------------
/** He has just been drawn and stands there like a drawing. The tip of the pen turns out to be a fairy. */
function wake(k: Stage) {
  const { tl, puppet, tick, pen } = k;
  const run = reel(k, CLIPS.wake!);
  const { light, burst } = dust(k);
  const TAP = 1.55;
  const HEAD_TOP: Pt = [51, 1];

  const way = flight([
    [0, ...pen],
    [0.3, 122, 138],
    [0.6, 62, 112],
    [0.85, -4, 84],
    [1.1, 14, 22],
    [1.32, 40, -22],
    [TAP, HEAD_TOP[0], HEAD_TOP[1] - 3],
    [1.8, 66, -20],
    [2.3, 90, -10],
    [2.9, 98, 4],
    [3.5, 92, -6],
    [3.9, 104, -14],
    [4.5, 190, -110],
  ]);
  const fairy = make("g", puppet.layers.world);
  const glow = make("g", fairy, { fill: FAIRY, stroke: "none" });
  make("circle", glow, { r: 7, opacity: 0.3 });
  make("circle", glow, { r: 4.6, opacity: 0.6 });
  const wings = [1, -1].map((side) => {
    const wing = make("path", fairy, {
      d: "M0 0C2-6 8-9 9.5-6.5C10.6-4.4 5-.6 0 0C4 .4 7 3 5.6 4.8C4.2 6.4 1 3 0 0",
      stroke: LIGHT,
      "stroke-width": 0.7,
    });
    return { wing, side };
  });
  make("circle", fairy, { r: 2.3, fill: "#FFC4E1", stroke: "none" });
  tick(() => {
    const t = tl.time();
    const [x, y] = way(t);
    const [x1] = way(t + 0.05);
    const pop = Math.min(1, t / 0.25);
    const bob = Math.sin(t * 9) * 0.8;
    fairy.setAttribute(
      "transform",
      `translate(${n2(x)} ${n2(y + bob)}) rotate(${n2(gsap.utils.clamp(-28, 28, (x1 - x) * 4))}) scale(${n2(0.3 + 0.7 * pop)})`,
    );
    fairy.setAttribute("opacity", String(n2(1 - gsap.utils.clamp(0, 1, (t - 4.2) / 0.3))));
    const flap = 0.45 + 0.55 * Math.abs(Math.sin(t * 26));
    for (const { wing, side } of wings)
      wing.setAttribute("transform", `scale(${n2(side * flap)} 1)`);
  });
  for (let t = 0.05; t < 4.3; t += t < 1.6 || t > 3.9 ? 0.045 : 0.16) {
    const [x, y] = way(t);
    light({
      t,
      x: x + rand(-2, 2),
      y: y + rand(-2, 2),
      vx: rand(-4, 4),
      vy: rand(0, 5),
      life: rand(0.5, 1),
      size: rand(0.35, 0.8),
    });
  }

  // tap on the head: it goes through him from top to toe
  burst(TAP, HEAD_TOP, 14, 30);
  for (let i = 0; i < 16; i++)
    light({
      t: TAP + 0.05 + i * 0.03,
      x: 58 + rand(-34, 34),
      y: 12 + i * 10,
      vx: rand(-5, 5),
      vy: rand(-6, 0),
      life: rand(0.4, 0.8),
      size: rand(0.5, 1.1),
    });
  k.glint(TAP + 0.02);
  brows(k, TAP + 0.05, -2, 0.12);
  k.mouth(TAP + 0.04, "oh");

  // these are my hands? This one, and that one
  const look = (t: number, rotation: number, duration: number) =>
    tl.to(k.el.headTilt, { rotation, svgOrigin: NECK, duration, ease: "sine.inOut" }, t);
  let t = run(TAP, 24, 44, 34);
  t = run(t, 44, 62, 28);
  look(t - 0.15, -2.5, 0.25);
  look(t + 0.25, 3.5, 0.3);
  t += 0.7;

  // they are! The thumbs-up is up to the portrait, which follows
  k.mouth(t, "grin");
  brows(k, t + 0.1, -0.6);
  look(t + 0.1, 0, 0.35);
  // his hands go down the way they came. 68 is the same drawing as 46.
  t = run(t, 62, 46, 36);
  t = run(t, 68, 85, 32);
  brows(k, t - 0.1, 0, 0.1);
  tl.to({}, { duration: 0.01 }, Math.max(t + 0.05, 4.5));
}

// ---------------- the spell ----------------
/** Light enough to read on the page's green. */
export const SPELLS = {
  Pink: "#FFC4E1",
  Blue: "#A6E4FF",
  Green: "#A8FFCB",
  Lilac: "#E2CEFF",
  Cream: "#FFFDF0",
};
/** One colour per letter: WEB DEV has as many letters as the flag has stripes. */
export const PRIDE = ["#FFA79B", "#FFC879", "#FFF6A0", "#9DF7AE", "#A5D8FF", "#DDBBFF"];
const PRIDE_CHANCE = 1 / 6;
let lastSpell = "";
/** The dev panel picks the next spell here. */
export const rigged: { spell?: string[] } = {};
const letters = () => {
  const of = (part: string) => [
    ...document.querySelectorAll<SVGPathElement>(`.heroPath-${part} path`),
  ];
  const pen = of("pen");
  return of("fill").map((fill, i) => ({ fill, pen: pen[i] }));
};
/** No spell without something to cast it on. */
export function nameInView() {
  const box = document.querySelector(".heroPath")?.getBoundingClientRect();
  return !!box && box.top > -box.height * 0.3 && box.bottom < innerHeight;
}
/** Colours the name from `from` (page x, y) outwards; without colours it goes back to its own. */
function paintName(colours: string[] | null, from?: Pt) {
  const all = letters();
  const spread = all.map(({ fill }) => {
    if (!from) return 0;
    const b = fill.getBoundingClientRect();
    return Math.hypot(b.x + b.width / 2 - from[0], b.y + b.height / 2 - from[1]);
  });
  const far = Math.max(1, ...spread);
  all.forEach(({ fill, pen }, i) => {
    // the last six are WEB DEV, so the flag starts over there
    const row = all.length - PRIDE.length;
    const colour = colours ? colours[(i < row ? i : i - row) % colours.length] : "";
    const wait = Math.round((spread[i] / far) * 550);
    fill.style.transition = `fill 0.3s ${wait}ms`;
    pen.style.transition = `stroke 0.3s ${wait}ms`;
    fill.style.fill = colour;
    pen.style.stroke = colour;
  });
}
function pickSpell() {
  const { spell } = rigged;
  rigged.spell = undefined;
  if (spell) return spell;
  if (Math.random() < PRIDE_CHANCE && lastSpell !== "pride") {
    lastSpell = "pride";
    return PRIDE;
  }
  lastSpell = gsap.utils.random(Object.values(SPELLS).filter((c) => c !== lastSpell));
  return [lastSpell];
}
/** Wand out of the pocket, a flick that recolours the name, and another one that undoes it. */
function wand(k: Stage) {
  const { tl, puppet, tick } = k;
  const clip = CLIPS.wand!;
  const run = reel(k, clip);
  const { light, burst } = dust(k);
  const world = puppet.layers.world as SVGGraphicsElement;
  const spell = pickSpell();
  k.onEnd(() => paintName(null));

  const ball = make("g", world, { fill: LIGHT, stroke: "none", display: "none" });
  make("circle", ball, { r: 5, opacity: 0.2 });
  make("circle", ball, { r: 2.2 });
  /** A spark leaves the wand at `t` (on video frame `frame`) and paints the name where it lands. */
  const cast = (t: number, frame: number, colours: string[] | null) => {
    const from = tipAt(clip, frame);
    const p = { u: 0 };
    let to: Pt = from;
    let page: Pt = [0, 0];
    let trail = 0;
    const FLY = 0.42;
    tl.to(
      p,
      {
        u: 1,
        duration: FLY,
        ease: "power1.in",
        onStart: () => {
          // the letter closest to him: bottom right
          const b = document.querySelector("[data-ink-from]")?.getBoundingClientRect();
          if (!b) return;
          page = [b.x + b.width / 2, b.y + b.height / 2];
          const q = new DOMPoint(...page).matrixTransform(world.getScreenCTM()!.inverse());
          to = [q.x, q.y];
          ball.setAttribute("fill", colours?.[0] ?? "#FFEA8C");
          ball.setAttribute("display", "inline");
          burst(t, from, 7, 12);
        },
        onUpdate: () => {
          const { u } = p;
          const side = 16 * Math.sin(Math.PI * u); // a slight curve
          const x = from[0] + (to[0] - from[0]) * u - side * 0.5;
          const y = from[1] + (to[1] - from[1]) * u - side;
          ball.setAttribute("transform", `translate(${n2(x)} ${n2(y)})`);
          if (u - trail > 0.05) {
            trail = u;
            const now = tl.time();
            light({ t: now, x, y, vx: rand(-4, 4), vy: rand(-3, 3), life: 0.6, size: 0.8 });
          }
        },
        onComplete: () => {
          ball.setAttribute("display", "none");
          burst(t + FLY, to, 14, 34);
          paintName(colours, page);
        },
      },
      t,
    );
  };
  // the tip leaves a glimmer while it swings
  let last: Pt = [0, 0];
  let frame = 0;
  tick(() => {
    if (frame < 82 || (frame > 98 && frame < 144) || frame > 156) return;
    const q = tipAt(clip, frame);
    if (Math.hypot(q[0] - last[0], q[1] - last[1]) < 9) return;
    last = q;
    light({ t: tl.time(), x: q[0], y: q[1], vx: 0, vy: 2, life: 0.5, size: 0.6 });
  });
  const swing = (t: number, from: number, to: number, fps: number) => {
    const now = { f: from };
    tl.to(
      now,
      { f: to, duration: (to - from) / fps, ease: "none", onUpdate: () => (frame = now.f) },
      t,
    );
    return run(t, from, to, fps);
  };

  // where did I put it... here
  let t = run(0, 1, 46, 32);
  brows(k, 0.3, -0.9);
  k.browFlash(t, 0.8);
  t = run(t, 46, 62, 26);
  t = run(t, 62, 81);
  k.glint(t - 0.2);
  k.mouth(t - 0.1, "oh");

  t = swing(t, 81, 98, 22);
  cast(t - 6 / 22, 92, spell);
  k.mouth(t, "grin");
  brows(k, t + 0.3, -1.6);
  k.browFlash(t + 0.9, 0.8);
  k.glint(t + 0.9);
  t = run(t, 98, 144, 21); // quite pleased with that

  brows(k, t, 0);
  t = swing(t, 144, 157, 22);
  cast(t - 3 / 22, 154, null);
  t = run(t, 157, 162, 12);
  k.browFlash(t, 0.6);
  // and back where it came from. 167 is the same drawing as 81.
  t = run(t + 0.25, 162, 167, 20);
  t = run(t, 81, 46, 34);
  t = run(t, 46, 1, 40);
  tl.to({}, { duration: 0.01 }, t + 0.05);
}

// ---------------- reading ----------------
/** A page or two, and then the plot twist. */
function read(k: Stage) {
  const { tl, el } = k;
  const run = reel(k, CLIPS.read!);
  const nod = (t: number, rotation: number, y: number, duration: number) =>
    tl.to(el.headTilt, { rotation, y, svgOrigin: NECK, duration, ease: "sine.inOut" }, t);

  let t = run(0, 1, 62, 27);
  k.mouth(t - 0.5, "flat");
  nod(t - 0.4, 3, 0.8, 0.5);
  brows(k, t - 0.3, 0.5);
  // line after line
  nod(t + 0.3, 4.4, 0.9, 0.7);
  nod(t + 1.0, 2.6, 0.9, 0.25);
  nod(t + 1.3, 4.4, 1, 0.7);
  t = run(t + 1.2, 62, 80);
  t = run(t, 80, 112, 26);
  nod(t - 0.9, 2.6, 0.9, 0.3);

  // no way
  t += 0.7;
  k.glint(t);
  k.mouth(t, "oh");
  brows(k, t, -2.2, 0.14);
  nod(t, -2, -0.6, 0.16);
  tl.to(el.lean, { scaleY: 1.012, svgOrigin: "56 172", duration: 0.12, ease: "back.out(2)" }, t);
  t += 1.4;
  // ha!
  k.mouth(t, "grin");
  nod(t, 1.5, 0, 0.3);
  tl.to(el.lean, { scaleY: 1, svgOrigin: "56 172", duration: 0.3 }, t);
  tl.to(
    el.mouthAct,
    { scaleY: 1.2, svgOrigin: "55 35", duration: 0.1, repeat: 9, yoyo: true, ease: "sine.inOut" },
    t + 0.2,
  );
  t += 1.4;
  k.glint(t);
  brows(k, t, 0, 0.3);
  nod(t, 0, 0, 0.4);
  // book shut and away. 116 is the same drawing as 62.
  t = run(t, 112, 116);
  t = run(t, 62, 1, 32);
  tl.to({}, { duration: 0.01 }, t + 0.05);
}

export const ACTS: Record<ActName, (k: Stage) => void> = { wake, wand, code, pets, read, idle };
