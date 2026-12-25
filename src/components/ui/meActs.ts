// What he does besides the moods: coding, the pets running by, and idling. All three are clips traced
// from video (meClips/), played by mePuppet.ts. Each one fills a single GSAP timeline and starts and
// ends lined up with the portrait, so MeSVG.astro can swap it back in.
import { gsap } from "gsap";
import { BG, linesAt, make, readClip, type Clip, type Pt, type Puppet } from "./mePuppet";
import codeClipUrl from "./meClips/code.json?url";
import happyClipUrl from "./meClips/happy.json?url";
import idleClipUrl from "./meClips/idle.json?url";
import petsClipUrl from "./meClips/pets.json?url";

export type ActName = "code" | "pets" | "idle";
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

export const ACTS: Record<ActName, (k: Stage) => void> = { code, pets, idle };
