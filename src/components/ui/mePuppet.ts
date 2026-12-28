// Plays the traced clips of the hero character (see meActs.ts) in the coordinate space and pen of
// meArt.ts. The body is drawn from the clip; the portrait's own live head rides on it.

export type Pt = [number, number];
/** SVG matrix a b c d e f */
type Mat = [number, number, number, number, number, number];

export const BG = "#567C71";
const NS = "http://www.w3.org/2000/svg";

const n2 = (v: number) => Math.round(v * 100) / 100;
const mul = (m: Mat, k: Mat): Mat => [
  m[0] * k[0] + m[2] * k[1],
  m[1] * k[0] + m[3] * k[1],
  m[0] * k[2] + m[2] * k[3],
  m[1] * k[2] + m[3] * k[3],
  m[0] * k[4] + m[2] * k[5] + m[4],
  m[1] * k[4] + m[3] * k[5] + m[5],
];
const css = (m: Mat) => `matrix(${m.map((v) => Math.round(v * 1e4) / 1e4).join(" ")})`;

export const make = (tag: string, parent: Element, attrs: Record<string, string | number> = {}) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  parent.appendChild(el);
  return el as SVGGraphicsElement;
};

/** What the acts draw on, back to front: behind him, the clip, in front of him. */
type Layers = Record<"worldBack" | "film" | "world", SVGGraphicsElement>;

/**
 * A traced clip (meClips/), in half video pixels. Its strokes live through time: any moment between
 * two video frames can be drawn, so it plays at the speed of the screen.
 * `h`: head pose per frame [frame, x, y, scale, angle, sideways turn].
 * `s`: strokes [first frame, frame it ends at (-1 = never), knots that are corners, key frames, knots per key].
 * `o`: a hand in front of the head: line, silhouette, [frame, x, y].
 * `tip`: [frame, x, y] of the end of his wand.
 * `f`: [frame, outline] of his body, page-coloured: hides whatever is behind him.
 */
type Stroke = [from: number, end: number, corners: number[], keys: number[], knots: number[][]];
type Strokes = { s: Stroke[] };
export type Clip = Strokes & {
  h: number[][];
  o?: { d: string; f: string; at: number[][] };
  f?: [frame: number, d: string][];
  tip?: number[][];
};
/** The files hold differences: from knot to knot in the first key, from key to key after that. */
export function readClip<T extends Strokes>(clip: T): T {
  for (const [, , , , knots] of clip.s)
    knots.forEach((v, i) =>
      v.forEach((d, j) => (v[j] = d + (i ? knots[i - 1][j] : j > 1 ? v[j - 2] : 0))),
    );
  return clip;
}
/** Row of a [frame, ...values] table at any moment. */
function rowAt(rows: number[][], frame: number) {
  let i = rows.findIndex((r) => r[0] > frame);
  if (i < 0) i = rows.length;
  const a = rows[Math.max(0, i - 1)];
  const b = rows[Math.min(rows.length - 1, i)];
  const k = b[0] > a[0] ? (frame - a[0]) / (b[0] - a[0]) : 0;
  return a.map((v, j) => v + (b[j] - v) * Math.min(1, Math.max(0, k)));
}
/** One stroke at a given moment: a smooth line through its knots, sharp at the corners. */
function strokePath([, , corners, keys, knots]: Stroke, frame: number) {
  let i = keys.findIndex((t) => t > frame);
  if (i < 0) i = keys.length;
  const a = knots[Math.max(0, i - 1)];
  const b = knots[Math.min(keys.length - 1, i)];
  const k = a === b ? 0 : (frame - keys[i - 1]) / (keys[i] - keys[i - 1]);
  const v = (j: number) => a[j] + (b[j] - a[j]) * k;
  const last = a.length / 2 - 1;
  const r = (n: number) => Math.round(n * 10) / 10;
  let d = `M${r(v(0))} ${r(v(1))}`;
  for (let n = 0; n < last; n++) {
    const from = n && !corners.includes(n) ? n - 1 : n;
    const to = n + 1 < last && !corners.includes(n + 1) ? n + 2 : n + 1;
    const c = [0, 1].map((o) => [
      v(2 * n + o) + (v(2 * n + 2 + o) - v(2 * from + o)) / 6,
      v(2 * n + 2 + o) - (v(2 * to + o) - v(2 * n + o)) / 6,
    ]);
    d += `C${r(c[0][0])} ${r(c[1][0])} ${r(c[0][1])} ${r(c[1][1])} ${r(v(2 * n + 2))} ${r(v(2 * n + 3))}`;
  }
  return d;
}
const still = new WeakMap<Stroke, string>();
export function linesAt(clip: Strokes, frame: number) {
  let d = "";
  for (const s of clip.s) {
    if (frame < s[0] || (s[1] >= 0 && frame >= s[1])) continue;
    let path = still.get(s);
    if (!path) {
      path = strokePath(s, frame);
      if (s[3].length === 1) still.set(s, path);
    }
    d += path;
  }
  return d;
}
/** Video pixels -> drawing units: scale and offset that lay his first head exactly over the portrait's. */
function camera({ h: [[, x, y, s]] }: Clip): Mat {
  return [1 / s, 0, 0, 1 / s, 50 - x / s, 30 - y / s];
}

/** The end of his wand, in drawing units. */
export function tipAt(clip: Clip, frame: number): Pt {
  const [k, , , , dx, dy] = camera(clip);
  const [, x, y] = rowAt(clip.tip!, frame);
  return [x * k + dx, y * k + dy];
}
/** The lines of his first drawing one by one, for the pen that draws him on arrival. */
export function firstLines(clip: Clip) {
  const half = mul(camera(clip), [0.5, 0, 0, 0.5, 0, 0]);
  return {
    lines: linesAt(clip, clip.h[0][0]).match(/M[^M]*/g)!,
    transform: css(half),
    /** Video units per drawing unit. */
    unit: 1 / half[0],
    toArt: (q: DOMPoint): Pt => [q.x * half[0] + half[4], q.y * half[0] + half[5]],
  };
}

export class Puppet {
  layers: Layers;
  private ride: SVGGraphicsElement;
  private filming = false;
  /** How far the face is turned to his left, in drawing units (MeSVG.astro bends the head art). */
  turn = 0;

  /** `under`/`over` sandwich the shared head group (`ride`). */
  constructor(
    under: SVGGraphicsElement,
    ride: SVGGraphicsElement,
    over: SVGGraphicsElement,
    groundClip: string,
  ) {
    this.ride = ride;
    this.layers = {
      worldBack: make("g", under),
      film: make("g", under, { "clip-path": `url(#${groundClip})` }),
      world: make("g", over),
    };
  }

  /** Drop every prop, and the clip if one was playing. */
  clear() {
    Object.values(this.layers).forEach((l) => l.replaceChildren());
    this.filming = false;
    this.turn = 0;
    this.ride.removeAttribute("transform");
    this.ride.removeAttribute("stroke-width");
  }
  /** Show a moment of a traced clip. His live head rides on it. */
  film(clip: Clip, frame: number) {
    const { film, world } = this.layers;
    if (!this.filming) {
      this.filming = true;
      make("path", film, { fill: BG, stroke: "none" });
      make("path", film);
      if (clip.o) {
        const hand = make("g", world);
        make("path", hand, { d: clip.o.f, fill: BG, stroke: "none" });
        make("path", hand, { d: clip.o.d });
        world.prepend(hand);
      }
    }
    const cam = camera(clip);
    const half = mul(cam, [0.5, 0, 0, 0.5, 0, 0]);
    const pen = String(n2(1 / half[0]));
    const [body, line] = film.children;
    if (clip.f) {
      const next = clip.f.findIndex(([f]) => f > frame);
      body.setAttribute("d", clip.f.at(next < 0 ? -1 : Math.max(0, next - 1))![1]);
      body.setAttribute("transform", css(half));
    }
    line.setAttribute("d", linesAt(clip, frame));
    line.setAttribute("transform", css(half));
    line.setAttribute("stroke-width", pen);
    if (clip.o) {
      const { at } = clip.o;
      const hand = world.children[0];
      const on = frame >= at[0][0] && frame < at[at.length - 1][0];
      hand.setAttribute("display", on ? "inline" : "none");
      const [, x, y] = rowAt(at, frame);
      hand.setAttribute("transform", css(mul(cam, [0.5, 0, 0, 0.5, x, y])));
      hand.setAttribute("stroke-width", pen);
    }
    const [, x, y, s, a, turn] = rowAt(clip.h, frame);
    this.turn = turn;
    const [c, z] = [s * Math.cos(a), s * Math.sin(a)];
    const head = mul(cam, [c, z, -z, c, x - 50 * c + 30 * z, y - 50 * z - 30 * c]);
    this.ride.setAttribute("transform", css(head));
    this.ride.setAttribute("stroke-width", String(n2(1 / Math.hypot(head[0], head[1]))));
  }
}
