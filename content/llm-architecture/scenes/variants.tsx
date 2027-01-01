// Scene 6 — variants: the block from scene 4 stays in view, with its stream along the bottom. The
// MLP box grows in place into 128 experts and back, then the attention box grows into four ways of
// keeping context, and finally both hold Qwen 4's parts while its name is decoded above them.
import { useSceneTimeline } from '@teach-me/player';
import {
  BLOCK,
  BlockDiagram,
  DRAWN_LINE,
  MONO,
  PARTS,
  PartGlyph,
  TokenChip,
  VectorStrip,
  monoWidth,
  narrationCues,
} from '../visuals';
import type { HalfId } from '../visuals';

const HALVES: readonly HalfId[] = ['attention', 'mlp'];
/** The diagram sits this far down, so its boxes have 70 units of free space above them. */
const BLOCK_Y = 64;
const boxAt = (id: HalfId) => ({ ...BLOCK[id].box, y: BLOCK[id].box.y + BLOCK_Y });
const BOX = { attention: boxAt('attention'), mlp: boxAt('mlp') };
/** The boxes, grown: same bottom edge, so the arrows still fit. */
const PANEL = {
  attention: { x: 4, y: 4, width: 170, height: 96 },
  mlp: { x: 146, y: 4, width: 170, height: 96 },
};
interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}
/** The MLP's outline (cut corners) with the same number of points at any size, so it can morph. */
const cutCorners = ({ x, y, width: w, height: h }: Rect) => {
  const c = 8;
  return [
    [x + c, y],
    [x + w - c, y],
    [x + w, y + c],
    [x + w, y + h - c],
    [x + w - c, y + h],
    [x + c, y + h],
    [x, y + h - c],
    [x, y + c],
  ]
    .map((p) => p.join(','))
    .join(' ');
};

// Experts: 16 × 8 small MLPs, a router and a sum along the panel's bottom edge.
const EXPERTS = 128;
const GRID = { x: 152, y: 8, dx: 10, dy: 9 };
const cellX = (i: number) => GRID.x + (i % 16) * GRID.dx;
const cellY = (i: number) => GRID.y + Math.floor(i / 16) * GRID.dy;
/** Small version of the MLP glyph, 8 × 8. */
const HEX = '0,2.4 4,0 8,2.4 8,5.6 4,8 0,5.6';
/** The grid appears by doubling: 1, 2, 4 … 128. Each expert splits off the one half a step back. */
const waveOf = (i: number) => (i === 0 ? 0 : Math.floor(Math.log2(i)) + 1);
const parentOf = (i: number) => (i === 0 ? 0 : i - 2 ** (waveOf(i) - 1));
const PICKS = {
  a: [5, 18, 40, 61, 67, 86, 109, 121],
  b: [10, 23, 35, 48, 73, 92, 98, 119],
};
const TOKENS = [
  { set: 'a', text: 'bug', id: 9876 },
  { set: 'b', text: 'is', id: 374 },
] as const;
const ROUTER = { x: BLOCK.mlp.up - 30, y: 82, width: 60, height: 15 };
const SUM = { x: BLOCK.mlp.down - 19, y: 82, width: 38, height: 15 };
const MYTHS = [
  { job: 'lawyer', expert: 17, y: 25, strike: 53 },
  { job: 'Python guy', expert: 81, y: 61, strike: 86 },
];

// Context: every row has a slot per token; what is filled is what a layer can still use.
const SLOTS = 18;
const SLOT = { x: 61, pitch: 6, w: 5, h: 14 };
const slotX = (i: number) => SLOT.x + i * SLOT.pitch;
const ROWS = ['full', 'window', 'linear', 'sparse'] as const;
type Kind = (typeof ROWS)[number];
const rowY = (kind: Kind) => 9 + ROWS.indexOf(kind) * 23.5;
const WINDOW = 4;
/** Tokens in the log when it appears, and when the linear row arrives. */
const LOG_START = 7;
const LOG_LINEAR = 11;
const STATE = { x: slotX(SLOTS - 4) - 1, width: 24, cells: 4 };
const LOOKUP = 3;
const SPARSE_PICKS = [1, 5, 6, 10, 14];
const stateShade = (step: number, i: number) => {
  const v = Math.sin((step + 3) * 12.9898 + (i + 1) * 78.233) * 43758.5453;
  return 0.3 + 0.65 * (v - Math.floor(v));
};

/** Column above the MLP box while the attention panel is open. */
const SIDE_X = 182;
const PATTERNS: readonly { id: string; name?: string; layers: readonly Kind[]; times: number }[] = [
  { id: 'gpt-oss', name: 'gpt-oss-20b', layers: ['window', 'full'], times: 12 },
  { id: 'qwen38', name: 'Qwen3.8-27B', layers: ['linear', 'linear', 'linear', 'full'], times: 16 },
  // Its name is the headline that grows later.
  { id: 'qwen4', layers: ['linear', 'linear', 'linear', 'sparse'], times: 10 },
];

/** One layer, drawn as a tiny version of its context row. */
function Layer({ kind, x, y, w, h }: { kind: Kind; x: number; y: number; w: number; h: number }) {
  const u = w / 11;
  const marks: Record<Kind, readonly (readonly [number, number])[]> = {
    full: [[1, 9]],
    window: [[7, 3]],
    linear: [],
    sparse: [
      [1.5, 1],
      [4, 1],
      [7.5, 1],
    ],
  };
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width={w} height={h} rx={2} fill="var(--tm-surface)" />
      <rect
        width={w}
        height={h}
        rx={2}
        fill={PARTS.attention.color}
        fillOpacity={0.12}
        stroke={PARTS.attention.color}
        strokeWidth={1.25}
      />
      {marks[kind].map(([left, width]) => (
        <rect
          key={left}
          x={left * u}
          y={2.5}
          width={width * u}
          height={h - 5}
          fill="var(--tm-accent)"
        />
      ))}
      {kind === 'linear' && (
        <rect
          x={w / 2 - 2.5}
          y={h / 2 - 2.5}
          width={5}
          height={5}
          fill="var(--tm-accent)"
          stroke="var(--tm-text)"
        />
      )}
    </g>
  );
}

// Qwen 4: its 256 experts as dots inside the normal box, eight routed plus one shared.
const DOT = { x: BOX.mlp.x + 6.3, y: BOX.mlp.y + 4.4, pitch: 2.7, size: 2 };
const dots = (indices: readonly number[]) =>
  indices
    .map(
      (i) =>
        `M${(DOT.x + (i % 32) * DOT.pitch).toFixed(2)} ${(DOT.y + Math.floor(i / 32) * DOT.pitch).toFixed(2)} h${DOT.size} v${DOT.size} h${-DOT.size} Z`,
    )
    .join(' ');
const ALL_DOTS = Array.from({ length: 256 }, (_, i) => i);
const ACTIVE_DOTS = [0, 22, 45, 74, 108, 131, 175, 206, 242];

const SPEC = 'Qwen4-35B-A3B';
const SPEC_FONT = 24;
const SPEC_X = 160 - monoWidth(SPEC, SPEC_FONT) / 2;
/** Left and right edge of a part of the name. */
const inName = (part: string) => {
  const left = SPEC_X + monoWidth(SPEC.slice(0, SPEC.indexOf(part)), SPEC_FONT);
  return [left + 1, left + monoWidth(part, SPEC_FONT) - 1] as const;
};
// Published, rounded parts; the files hold 56.8B, so these are off by 0.2B.
const FILE = { x: 8, y: 33, w: 304, h: 18 };
const fileW = (billions: number) => (FILE.w * billions) / 57;
const FILE_X = { table: FILE.x + fileW(35), mtp: FILE.x + fileW(55) };

export function VariantsAnimation() {
  const ref = useSceneTimeline<SVGSVGElement>((tl, segments) => {
    const { at, dur } = narrationCues(segments);
    /** First appearance of an element (also hides it from the start). */
    const show = (
      target: string | string[],
      seg: string,
      pos: number,
      seconds = 0.3,
      stagger = 0,
    ) =>
      tl.fromTo(
        target,
        { opacity: 0 },
        { opacity: 1, duration: dur(seg, seconds), stagger: dur(seg, stagger) },
        pos,
      );
    const fade = (
      target: string | string[],
      opacity: number,
      seg: string,
      pos: number,
      seconds = 0.2,
    ) => tl.to(target, { opacity, duration: dur(seg, seconds) }, pos);
    /** Draw a DRAWN_LINE; hidden until it starts, because undrawn lines can leave a dot. */
    const draw = (target: string, seg: string, pos: number, seconds = 0.4, stagger = 0) =>
      tl
        .set(target, { opacity: 0 }, 0)
        .set(target, { opacity: 1, stagger: dur(seg, stagger) }, pos)
        .fromTo(
          target,
          { strokeDashoffset: 100 },
          {
            strokeDashoffset: 0,
            duration: dur(seg, seconds),
            stagger: dur(seg, stagger),
            ease: 'power1.inOut',
          },
          pos,
        );
    const ease = 'power2.inOut';
    const wires = (id: HalfId) =>
      ['up', 'down', 'norm', 'plus'].map((part) => `.block-${part}-${id}`);

    // skeleton — the block again; both boxes lift out and leave an empty slot.
    let s = 'skeleton';
    draw('.block-stream', s, at(s), 0.6);
    HALVES.forEach((id, i) => {
      show([...wires(id), `.block-${id}`], s, at(s, undefined, 0.2 + 0.25 * i), 0.3);
    });
    show(['.block-x-0', '.block-x-1', '.block-x-2'], s, at(s, undefined, 0.2), 0.2, 0.25);
    const lift = at(s, 'They swap', 0.1);
    tl.set('.slot', { opacity: 0 }, 0).set('.slot', { opacity: 1 }, lift);
    tl.set('.veil', { opacity: 0 }, 0);
    HALVES.forEach((id, i) =>
      tl.fromTo(
        `.block-${id}`,
        { y: 0 },
        { y: -33, duration: dur(s, 0.5), ease },
        i === 0 ? lift : at(s, 'the two boxes', -0.2),
      ),
    );
    show('.goal-memory', s, at(s, 'memory', -0.2), 0.3);
    show('.goal-bandwidth', s, at(s, 'bandwidth', -0.2), 0.3);

    // expert-grid — the MLP goes back in, grows, and splits until there are 128.
    s = 'expert-grid';
    fade('.goal', 0, s, at(s), 0.2);
    tl.to(['.block-attention', '.block-mlp'], { y: 0, duration: dur(s, 0.4), ease }, at(s));
    tl.set('.slot', { opacity: 0 }, at(s, undefined, 0.4));
    fade('.veil-attention', 1, s, at(s, undefined, 0.4), 0.3);
    const grow = at(s, 'replaces', -0.4);
    tl.set('.mlp-panel', { opacity: 0 }, 0).set('.mlp-panel', { opacity: 1 }, grow);
    fade('.block-mlp', 0, s, grow, 0.05);
    tl.fromTo(
      '.mlp-outline',
      { attr: { points: cutCorners(BOX.mlp) } },
      { attr: { points: cutCorners(PANEL.mlp) }, duration: dur(s, 0.6), ease },
      grow,
    );
    const split = at(s, 'with many');
    const waves = Math.log2(EXPERTS) + 1;
    const waveStep = (at(s, 'per layer', -0.4) - split) / waves;
    tl.set('.expert', { opacity: 0 }, 0);
    Array.from({ length: waves }, (_, w) => {
      // The first one is there as soon as the panel is open.
      tl.set(`.expert-wave-${w}`, { opacity: 1 }, w ? split + w * waveStep : grow + dur(s, 0.45));
      tl.set('.expert-count', { textContent: String(2 ** w) }, split + w * waveStep);
    });
    tl.fromTo(
      '.expert',
      { x: (i: number) => cellX(parentOf(i)), y: (i: number) => cellY(parentOf(i)) },
      {
        x: (i: number) => cellX(i),
        y: (i: number) => cellY(i),
        duration: waveStep * 0.8,
        stagger: (i: number) => waveOf(i) * waveStep,
        ease: 'power2.out',
      },
      split,
    );
    show('.expert-total', s, split + waveStep, 0.15);
    show('.per-layer', s, at(s, 'per layer', -0.1), 0.25);
    show('.moe-name', s, at(s, 'in this', -0.1), 0.3);

    // expert-routing — a token's vector reaches the router, eight light up; then the next token.
    s = 'expert-routing';
    fade('.per-layer', 0, s, at(s), 0.15);
    show(['.router', '.sum'], s, at(s), 0.25);
    show('.token-a', s, at(s, undefined, 0.15), 0.2);
    show('.token-b', s, at(s, 'The next', -0.1), 0.2);
    show('.token-mark', s, at(s, undefined, 0.15), 0.2);
    tl.fromTo(
      '.token-mark',
      { attr: { x: 6 } },
      { attr: { x: 42 }, duration: dur(s, 0.3), ease },
      at(s, 'The next'),
    );
    TOKENS.forEach(({ set }) => {
      const start = set === 'a' ? at(s, undefined, 0.2) : at(s, 'The next');
      const pick = start + dur(s, 0.6);
      if (set === 'b') fade(['.lit-a', '.fan-a'], 0, s, start, 0.2);
      tl.set(`.copy-${set}`, { opacity: 0 }, 0)
        .set(`.copy-${set}`, { opacity: 1 }, start)
        .fromTo(
          `.copy-${set}`,
          { y: BLOCK.streamY - 34 },
          { y: 14, duration: dur(s, 0.55), ease: 'power1.in' },
          start,
        )
        .set(`.copy-${set}`, { opacity: 0 }, pick);
      draw(`.fan-${set}`, s, pick, 0.35, 0.04);
      show(`.lit-${set}`, s, pick + dur(s, 0.3), 0.15, 0.04);
      const out = pick + dur(s, 0.8);
      tl.set(`.result-${set}`, { opacity: 0 }, 0)
        .set(`.result-${set}`, { opacity: 1 }, out)
        .fromTo(
          `.result-${set}`,
          { y: 14 },
          { y: BLOCK.streamY - 30, duration: dur(s, 0.5), ease: 'power1.out' },
          out,
        );
      fade(`.result-${set}`, 0, s, out + dur(s, 0.5), 0.15);
    });
    show('.eight-each', s, at(s, 'eight per', 0.1), 0.25);

    // expert-cost — all experts light up for memory, eight for bandwidth.
    s = 'expert-cost';
    fade(['.moe-text', '.fan-b'], 0, s, at(s), 0.2);
    const wave = (opacity: number, seg: string, pos: number) =>
      tl.to(
        '.expert-shape',
        {
          attr: { 'fill-opacity': opacity },
          duration: dur(seg, 0.25),
          stagger: (i: number) => (i % 16) * dur(seg, 0.03),
        },
        pos,
      );
    const bar = (target: string, width: number, pos: number) =>
      tl.fromTo(
        target,
        { attr: { width: 0 } },
        { attr: { width }, duration: dur(s, 0.6), ease: 'power2.out' },
        pos,
      );
    show('.stored', s, at(s, undefined, 0.2), 0.2);
    bar('.stored-bar', 134, at(s, undefined, 0.3));
    wave(0.75, s, at(s, undefined, 0.3));
    const used = at(s, 'but uses');
    show('.used', s, used, 0.2);
    bar('.used-bar', (134 * 3.04) / 30.53, used);
    wave(0.22, s, used);
    show('.stored-name', s, at(s, 'Memory', -0.1), 0.25);
    wave(0.75, s, at(s, 'Memory', -0.1));
    show('.used-name', s, at(s, 'bandwidth', -0.1), 0.25);
    wave(0.22, s, at(s, 'bandwidth', -0.2));

    // expert-myth — two job titles, crossed out and replaced with what is really known.
    s = 'expert-myth';
    fade(['.cost', '.lit-b'], 0, s, at(s), 0.2);
    MYTHS.forEach((_, i) => {
      const start = i === 0 ? at(s, 'a lawyer', -0.3) : at(s, 'a Python', -0.1);
      show(`.myth-ring-${i}`, s, start, 0.2);
      show(`.myth-job-${i}`, s, start, 0.25);
      draw(`.myth-strike-${i}`, s, at(s, 'The split', -0.35 + 0.15 * i), 0.25);
      const swap = at(s, 'is learned', 0.2 + 0.15 * i);
      fade([`.myth-job-${i}`, `.myth-strike-${i}`], 0, s, swap, 0.15);
      show(`.myth-number-${i}`, s, swap + dur(s, 0.18), 0.25);
    });
    // Training nudges all of them; no blocks or columns emerge.
    [1, 2, 3].forEach((step) =>
      tl.to(
        '.expert-shape',
        {
          attr: { 'fill-opacity': (i: number) => 0.8 * stateShade(step, i) - 0.1 },
          duration: dur(s, 0.5),
        },
        at(s, 'is learned', 0.6 * (step - 1)),
      ),
    );
    show('.myth-learned', s, at(s, 'rarely', -0.2), 0.3);

    // sliding-window — the MLP closes, attention opens; the log grows and the window slides.
    s = 'sliding-window';
    fade(['.myth', '.mlp-inside'], 0, s, at(s), 0.15);
    tl.to(
      '.mlp-outline',
      { attr: { points: cutCorners(BOX.mlp) }, duration: dur(s, 0.4), ease },
      at(s, undefined, 0.1),
    );
    const closed = at(s, undefined, 0.5);
    tl.set('.mlp-panel', { opacity: 0 }, closed).set('.block-mlp', { opacity: 1 }, closed);
    fade('.veil-mlp', 1, s, at(s, undefined, 0.2), 0.3);
    fade('.veil-attention', 0, s, at(s), 0.2);
    const open = at(s, undefined, 0.35);
    tl.set('.attention-panel', { opacity: 0 }, 0).set('.attention-panel', { opacity: 1 }, open);
    fade('.block-attention', 0, s, open, 0.05);
    tl.fromTo(
      '.attention-outline',
      { attr: { ...BOX.attention } },
      { attr: { ...PANEL.attention }, duration: dur(s, 0.45), ease },
      open,
    );
    const rowIn = at(s, undefined, 0.85);
    show('.row-full', s, rowIn, 0.2);
    show('.row-window', s, at(s, 'every other', -0.3), 0.25);
    show('.side-gpt-oss', s, at(s, 'In gpt', 0.1), 0.25);
    show('.last-128', s, at(s, 'the last', -0.1), 0.3);
    tl.set(['.kept-full', '.kept-window'], { opacity: 0 }, 0);
    /** Arrival time of every token in the log. */
    const slide = at(s, 'only sees', -0.1);
    const slideStep = (at('linear-state') - dur(s, 0.3) - slide) / (LOG_LINEAR - LOG_START);
    const absorb = at('linear-state', 'as Qwen');
    const grown = (at('linear-catch') - dur('linear-state', 0.3) - absorb) / (SLOTS - LOG_LINEAR);
    const arrival = Array.from({ length: SLOTS }, (_, i) =>
      i < LOG_START
        ? rowIn + dur(s, 0.05 * i)
        : i < LOG_LINEAR
          ? slide + (i - LOG_START) * slideStep
          : absorb + (i - LOG_LINEAR) * grown,
    );
    arrival.forEach((t, i) => {
      const quick = dur(s, 0.15);
      tl.set(`.place-${i}`, { opacity: 0 }, 0).to(
        `.place-${i}`,
        { opacity: 1, duration: quick },
        t,
      );
      tl.to(`.kept-full-${i}`, { opacity: 1, duration: quick }, t);
      const drop = arrival[i + WINDOW];
      // What has already left the window when the row appears never lights up.
      if (i + WINDOW >= LOG_START) tl.to(`.kept-window-${i}`, { opacity: 1, duration: quick }, t);
      if (drop !== undefined && i + WINDOW >= LOG_START)
        tl.to(`.kept-window-${i}`, { opacity: 0, duration: quick }, drop);
    });
    tl.fromTo(
      '.window-frame',
      { attr: { x: slotX(LOG_START - WINDOW) - 1.5 } },
      { attr: { x: slotX(LOG_START - WINDOW) - 1.5 }, duration: 0.01 },
      0,
    );
    for (let i = LOG_START; i < SLOTS; i++)
      tl.to(
        '.window-frame',
        { attr: { x: slotX(i - WINDOW + 1) - 1.5 }, duration: dur(s, 0.15) },
        arrival[i],
      );

    // linear-state — every token is folded into one small state; the log above keeps growing.
    s = 'linear-state';
    fade(['.side-gpt-oss', '.last-128'], 0, s, at(s), 0.2);
    show('.log-ring', s, at(s, 'the log', -0.2), 0.2);
    fade('.log-ring', 0, s, at(s, 'as Qwen'), 0.25);
    show('.row-linear', s, at(s, 'with a', -0.1), 0.25);
    show('.side-qwen38', s, at(s, 'as Qwen', 0.1), 0.25);
    const fold = at(s, 'running', -0.1);
    const foldStep = dur(s, 0.09);
    tl.set('.folded', { opacity: 0 }, 0);
    Array.from({ length: SLOTS }, (_, i) => {
      const t = i < LOG_LINEAR ? fold + i * foldStep : (arrival[i] ?? 0);
      const travel = Math.max(0, STATE.x + 6 - slotX(i));
      if (travel > 0)
        tl.set(`.folded-${i}`, { opacity: 1 }, t)
          .fromTo(
            `.folded-${i}`,
            { x: 0 },
            { x: travel, duration: dur(s, 0.4), ease: 'power1.in' },
            t,
          )
          .set(`.folded-${i}`, { opacity: 0 }, t + dur(s, 0.4));
      const after = t + (travel > 0 ? dur(s, 0.35) : 0);
      for (let c = 0; c < STATE.cells; c++)
        tl.set(`.state-cell-${c}`, { attr: { 'fill-opacity': stateShade(i, c) } }, after);
    });
    show('.never-grows', s, at(s, 'Its state', -0.1), 0.3);

    // linear-catch — look up one old token: gone from the state, still in the log.
    s = 'linear-catch';
    fade('.never-grows', 0, s, at(s), 0.2);
    const lookup = (row: string, start: number) => {
      show(`.lookup-${row}`, s, start, 0.1);
      tl.fromTo(
        `.lookup-ring-${row}`,
        { attr: { x: slotX(SLOTS - 1) - 3 } },
        { attr: { x: slotX(LOOKUP) - 3 }, duration: dur(s, 0.7), ease },
        start,
      );
    };
    lookup('linear', at(s, undefined, 0.15));
    show('.missing', s, at(s, 'lossy', -0.1), 0.2);
    show('.is-lossy', s, at(s, 'lossy'), 0.3);
    show('.fourth-ring', s, at(s, 'every fourth', -0.1), 0.25);
    lookup('full', at(s, 'keeps full', -0.2));
    show('.is-direct', s, at(s, 'direct access', -0.1), 0.3);

    // sparse-index — the whole log is stored, the index sweeps over it, a few tokens get read.
    s = 'sparse-index';
    fade(['.catch', '.side-qwen38'], 0, s, at(s), 0.2);
    show('.row-sparse', s, at(s), 0.2);
    show('.stored-token', s, at(s, 'keep', -0.2), 0.12, 0.06);
    show('.side-stored', s, at(s, 'the log'), 0.25);
    const scan = at(s, 'uses', -0.1);
    const scanTime = at(s, 'to pick', 0.3) - scan;
    show('.index-cursor', s, scan - dur(s, 0.1), 0.1);
    tl.fromTo(
      '.index-cursor',
      { attr: { x: slotX(SLOTS - 1) - 1.5 } },
      { attr: { x: slotX(0) - 1.5 }, duration: scanTime, ease: 'none' },
      scan,
    );
    fade('.index-cursor', 0, s, scan + scanTime, 0.15);
    show('.side-index', s, scan, 0.25);
    tl.set('.picked', { opacity: 0 }, 0);
    SPARSE_PICKS.forEach((slot) =>
      tl.to(
        `.picked-${slot}`,
        { opacity: 1, duration: dur(s, 0.12) },
        scan + scanTime * (1 - slot / (SLOTS - 1)),
      ),
    );
    show('.side-read', s, at(s, 'read less', -0.1), 0.25);

    // qwen-four — only the rows it uses stay; the other box gets its experts.
    s = 'qwen-four';
    fade('.side-sparse', 0, s, at(s), 0.2);
    tl.set('.spec-name', { x: SIDE_X, y: 15, scale: 0.5, svgOrigin: '0 0' }, 0);
    show('.spec-name', s, at(s, undefined, 0.2), 0.25);
    fade(['.row-full', '.row-window'], 0.2, s, at(s, 'from', -0.1), 0.3);
    fade('.veil-mlp', 0, s, at(s, 'combines', -0.1), 0.3);
    tl.set('.qwen-experts', { opacity: 0 }, 0);
    fade('.qwen-experts', 1, s, at(s, 'experts', -0.2), 0.3);
    // Gone first, so its label doesn't show through the experts.
    fade('.block-mlp', 0, s, at(s, 'experts', -0.4), 0.2);
    show('.side-256', s, at(s, 'experts', -0.1), 0.25);
    show('.layer-qwen4', s, at(s, 'linear layers', -0.1), 0.15, 0.15);
    show('.times-qwen4', s, at(s, 'sparse', 0.2), 0.25);

    // read-spec — attention closes around the mix, the name grows and gets decoded.
    s = 'read-spec';
    fade(['.rows', '.side-qwen4'], 0, s, at(s), 0.15);
    tl.to(
      '.attention-outline',
      { attr: { ...BOX.attention }, duration: dur(s, 0.45), ease },
      at(s, undefined, 0.1),
    );
    show('.qwen-layers', s, at(s, undefined, 0.5), 0.2);
    tl.to(
      '.spec-name',
      { x: SPEC_X, y: 25, scale: 1, duration: dur(s, 0.6), ease },
      at(s, undefined, 0.2),
    );
    draw('.mark-stored', s, at(s, '35B', -0.1), 0.25);
    show('.says-stored', s, at(s, 'thirty-five', -0.2), 0.25);
    show('.dots-all', s, at(s, 'thirty-five', -0.1), 0.4);
    draw('.mark-active', s, at(s, 'A3B', -0.1), 0.25);
    fade('.dots-all', 0, s, at(s, 'three billion', -0.2), 0.3);
    show('.says-active', s, at(s, 'three billion', -0.2), 0.25);

    // hidden-table — the bar covers what the name says; the file is longer.
    s = 'hidden-table';
    fade('.says', 0, s, at(s), 0.15);
    show('.file-named', s, at(s, undefined, 0.15), 0.25);
    tl.fromTo(
      '.file-frame',
      { attr: { width: fileW(35) } },
      { attr: { width: FILE.w }, duration: dur(s, 0.7), ease },
      at(s, 'file size', -0.1),
    );
    show('.file-frame', s, at(s, undefined, 0.15), 0.25);
    show('.file-total', s, at(s, 'too', -0.1), 0.25);
    const reveal = at(s, 'omits', -0.1);
    tl.fromTo(
      '.file-table',
      { attr: { width: 0 } },
      { attr: { width: fileW(20) }, duration: dur(s, 0.6), ease },
      reveal,
    );
    show('.file-table', s, reveal, 0.05);
    show('.file-table-name', s, at(s, 'twenty', 0.1), 0.25);
    show('.file-mtp', s, at(s, 'lookup'), 0.3);
  });

  const accent = 'var(--tm-accent)';
  const pink = PARTS.mlp.color;
  const orange = PARTS.attention.color;
  const teal = PARTS.embedding.color;
  const muted = { fontSize: 12, fill: 'var(--tm-muted)' } as const;
  const strong = { fontSize: 12, fontWeight: 600, fill: 'var(--tm-text)' } as const;
  const name = { ...strong, fontFamily: MONO, fontWeight: 700 } as const;
  const big = { ...strong, fontSize: 20, fontWeight: 700 } as const;
  const line = { fill: 'none', stroke: 'var(--tm-text)', strokeWidth: 1.75 } as const;
  const [storedL, storedR] = inName('35B');
  const [activeL, activeR] = inName('A3B');

  const slots = (kind: Kind, className: string, opacity: number, only?: readonly number[]) =>
    Array.from({ length: SLOTS }, (_, i) => i)
      .filter((i) => !only || only.includes(i))
      .map((i) => (
        <rect
          key={i}
          className={`${className} ${className}-${i}`}
          x={slotX(i)}
          y={rowY(kind)}
          width={SLOT.w}
          height={SLOT.h}
          fill={accent}
          fillOpacity={opacity}
        />
      ));

  return (
    <svg
      ref={ref}
      viewBox="0 0 320 180"
      role="img"
      aria-label={
        'The transformer block with swapped parts. The MLP becomes a mixture of experts: in ' +
        'Qwen3-30B-A3B a router picks 8 of 128 experts per layer for each token, so 30.5 billion ' +
        'parameters sit in memory and about 3 billion are read per token. Attention has four ' +
        'variants: full keeps every token; a sliding window keeps the last 128, in every other ' +
        'layer of gpt-oss-20b; linear keeps one state of fixed size, in three of four layers of ' +
        'Qwen3.8-27B; sparse stores every token but reads a few picked by an index. Qwen4-35B-A3B ' +
        'combines 256 experts with three linear layers per sparse layer. 35B core weights and 3B ' +
        'active, but its files hold 56.8B: the name leaves out a 20B lookup table and 2B for ' +
        'multi-token prediction.'
      }
    >
      <g aria-hidden="true">
        <g className="slot" fill="none" strokeWidth={1.5} strokeDasharray="4 3">
          <rect {...BOX.attention} rx={12} stroke={orange} />
          <polygon points={cutCorners(BOX.mlp)} stroke={pink} />
        </g>
        <BlockDiagram y={BLOCK_Y}>
          {TOKENS.map(({ set, id }) => (
            <g key={set}>
              <g transform={`translate(${BLOCK.mlp.up - BLOCK.strip.width / 2} 0)`}>
                <g className={`copy-${set}`}>
                  <VectorStrip {...BLOCK.strip} seed={id} cells={6} />
                </g>
              </g>
              <g transform={`translate(${BLOCK.mlp.down - BLOCK.strip.width / 2} 0)`}>
                <g className={`result-${set}`}>
                  <VectorStrip {...BLOCK.strip} seed={id + 7} cells={6} />
                </g>
              </g>
            </g>
          ))}
        </BlockDiagram>

        {/* Dims the half that isn't the topic; fading its parts would let lines show through. */}
        {HALVES.map((id) => (
          <path
            key={id}
            className={`veil veil-${id}`}
            // Down to the stream at the left line, and only to the plus sign at the right one.
            d={`M${BOX[id].x - 10} 68 h110 v91 h-82 v6 h-12 v-6 h-16 Z`}
            fill="var(--tm-surface)"
            fillOpacity={0.65}
          />
        ))}

        {/* skeleton */}
        <g className="goal">
          <text
            className="goal-memory"
            x={160}
            y={14}
            textAnchor="middle"
            {...strong}
            fontSize={14}
          >
            memory: store less
          </text>
          <text
            className="goal-bandwidth"
            x={160}
            y={31}
            textAnchor="middle"
            {...strong}
            fontSize={14}
          >
            bandwidth: read less
          </text>
        </g>

        {/* expert-* */}
        <g className="mlp-panel">
          <polygon
            className="mlp-outline"
            points={cutCorners(PANEL.mlp)}
            fill="var(--tm-surface)"
          />
          <polygon
            className="mlp-outline"
            points={cutCorners(PANEL.mlp)}
            fill={pink}
            fillOpacity={0.1}
            stroke={pink}
            strokeWidth={1.5}
          />
          <g className="mlp-inside">
            {Array.from({ length: EXPERTS }, (_, i) => (
              <g key={i} className={`expert expert-wave-${waveOf(i)}`}>
                <polygon
                  className="expert-shape"
                  points={HEX}
                  fill={pink}
                  fillOpacity={0.22}
                  stroke={pink}
                  strokeWidth={0.75}
                />
              </g>
            ))}
            {TOKENS.map(({ set }) => (
              <g key={set}>
                {PICKS[set].map((i) => (
                  <path
                    key={i}
                    className={`fan-${set}`}
                    d={`M${BLOCK.mlp.up} ${ROUTER.y} L${cellX(i) + 4} ${cellY(i) + 4}`}
                    {...DRAWN_LINE}
                    stroke="var(--tm-text)"
                    strokeWidth={1}
                  />
                ))}
                {PICKS[set].map((i) => (
                  <g key={i} transform={`translate(${cellX(i)} ${cellY(i)})`}>
                    <polygon
                      className={`lit-${set}`}
                      points={HEX}
                      fill={pink}
                      stroke="var(--tm-text)"
                      strokeWidth={1.75}
                    />
                  </g>
                ))}
              </g>
            ))}
            {[
              { id: 'router', box: ROUTER },
              { id: 'sum', box: SUM },
            ].map(({ id, box }) => (
              <g key={id} className={id}>
                <rect
                  {...box}
                  rx={3}
                  fill="var(--tm-surface)"
                  stroke="var(--tm-text)"
                  strokeWidth={1.25}
                />
                <text x={box.x + box.width / 2} y={box.y + 11.5} textAnchor="middle" {...strong}>
                  {id}
                </text>
              </g>
            ))}
          </g>
        </g>
        <g className="moe-text">
          <text className="moe-name" x={6} y={15} {...name}>
            Qwen3-30B-A3B
          </text>
          <g className="expert-total">
            <text className="expert-count" x={43} y={39} textAnchor="end" {...big}>
              128
            </text>
            <text x={49} y={39} {...big}>
              experts
            </text>
          </g>
          <text className="per-layer" x={6} y={58} {...strong} fontSize={14}>
            per layer
          </text>
          {TOKENS.map(({ set, text }, i) => (
            <g key={set} className={`token-${set}`}>
              <TokenChip text={text} x={6 + i * 36} y={46} />
            </g>
          ))}
          <rect className="token-mark" x={6} y={64} width={26} height={3} fill={pink} />
          <text className="eight-each" x={76} y={58} {...strong} fontSize={14}>
            8 each
          </text>
        </g>
        <g className="cost">
          <g className="stored">
            <text x={6} y={14} {...strong} fontSize={14}>
              30.5B stored
            </text>
            <rect x={6} y={19} width={134} height={15} fill="none" stroke="var(--tm-text)" />
            <rect
              className="stored-bar"
              x={6}
              y={19}
              width={134}
              height={15}
              fill={pink}
              fillOpacity={0.4}
            />
          </g>
          <text className="stored-name" x={12} y={31} {...strong}>
            memory
          </text>
          <g className="used">
            <text x={6} y={48} {...strong} fontSize={14}>
              ~3B used
            </text>
            <rect
              className="used-bar"
              x={6}
              y={52}
              width={13.3}
              height={15}
              fill={pink}
              fillOpacity={0.4}
              stroke="var(--tm-text)"
            />
          </g>
          <text className="used-name" x={25} y={64} {...strong}>
            bandwidth
          </text>
        </g>
        <g className="myth">
          {MYTHS.map(({ job, expert, y, strike }, i) => (
            <g key={job}>
              <g className={`myth-ring-${i}`}>
                <path
                  d={`M94 ${cellY(expert) + 4} H${cellX(expert) - 2}`}
                  {...line}
                  strokeWidth={1.25}
                />
                <rect
                  x={cellX(expert) - 2}
                  y={cellY(expert) - 2}
                  width={12}
                  height={12}
                  rx={2}
                  {...line}
                  strokeWidth={2}
                />
              </g>
              <text className={`myth-job-${i}`} x={6} y={y} {...strong} fontSize={14}>
                {job}
              </text>
              <path
                className={`myth-strike-${i}`}
                d={`M3 ${y - 4.5} h${strike}`}
                {...DRAWN_LINE}
                stroke="var(--tm-text)"
                strokeWidth={2}
              />
              <text className={`myth-number-${i}`} x={6} y={y} {...strong} fontSize={14}>
                expert {expert}
              </text>
            </g>
          ))}
          <text className="myth-learned" x={6} y={43} {...muted}>
            found by training
          </text>
        </g>

        {/* sliding-window to qwen-four */}
        <g className="attention-panel">
          <rect
            className="attention-outline"
            {...PANEL.attention}
            rx={12}
            fill="var(--tm-surface)"
          />
          <rect
            className="attention-outline"
            {...PANEL.attention}
            rx={12}
            fill={orange}
            fillOpacity={0.1}
            stroke={orange}
            strokeWidth={1.5}
          />
          <g className="rows">
            {ROWS.map((kind) => (
              <g key={kind} className={`row-${kind}`}>
                <text x={11} y={rowY(kind) + 11.5} {...strong}>
                  {kind}
                </text>
                {Array.from({ length: SLOTS }, (_, i) => (
                  <rect
                    key={i}
                    className={`place-${i}`}
                    x={slotX(i) + 0.25}
                    y={rowY(kind) + 0.25}
                    width={SLOT.w - 0.5}
                    height={SLOT.h - 0.5}
                    fill="var(--tm-surface)"
                    stroke="var(--tm-muted)"
                    strokeOpacity={0.6}
                    strokeWidth={0.5}
                  />
                ))}
                {kind === 'full' && slots(kind, 'kept-full', 0.9)}
                {kind === 'window' && (
                  <>
                    {slots(kind, 'kept-window', 0.9)}
                    <rect
                      className="window-frame"
                      x={slotX(SLOTS - WINDOW) - 1.5}
                      y={rowY(kind) - 2}
                      width={WINDOW * SLOT.pitch + 2}
                      height={SLOT.h + 4}
                      rx={2}
                      {...line}
                    />
                  </>
                )}
                {kind === 'linear' && (
                  <>
                    {slots(kind, 'folded', 0.9)}
                    <g transform={`translate(${STATE.x} ${rowY(kind) - 2})`}>
                      <rect width={STATE.width} height={SLOT.h + 4} fill="var(--tm-surface)" />
                      {Array.from({ length: STATE.cells }, (_, c) => (
                        <rect
                          key={c}
                          className={`state-cell-${c}`}
                          x={(c * STATE.width) / STATE.cells}
                          width={STATE.width / STATE.cells}
                          height={SLOT.h + 4}
                          fill={accent}
                          fillOpacity={0.3}
                        />
                      ))}
                      <rect width={STATE.width} height={SLOT.h + 4} rx={2} {...line} />
                    </g>
                  </>
                )}
                {kind === 'sparse' && (
                  <>
                    {slots(kind, 'stored-token', 0.25)}
                    {slots(kind, 'picked', 1, SPARSE_PICKS)}
                    <rect
                      className="index-cursor"
                      x={slotX(0) - 1.5}
                      y={rowY(kind) - 2}
                      width={SLOT.w + 3}
                      height={SLOT.h + 4}
                      rx={1.5}
                      {...line}
                    />
                  </>
                )}
              </g>
            ))}
            <rect
              className="log-ring"
              x={slotX(0) - 3}
              y={rowY('full') - 3}
              width={LOG_LINEAR * SLOT.pitch + 5}
              height={SLOT.h + 6}
              rx={3}
              {...line}
            />
            <g className="catch">
              {(['linear', 'full'] as const).map((row) => (
                <g key={row} className={`lookup-${row}`}>
                  <rect
                    className={`lookup-ring-${row}`}
                    x={slotX(LOOKUP) - 3}
                    y={rowY(row) - 3}
                    width={SLOT.w + 6}
                    height={SLOT.h + 6}
                    rx={2}
                    {...line}
                    strokeWidth={2}
                  />
                </g>
              ))}
              <g className="missing">
                <rect
                  x={slotX(LOOKUP) - 3}
                  y={rowY('linear') - 3}
                  width={SLOT.w + 6}
                  height={SLOT.h + 6}
                  rx={2}
                  {...line}
                  fill="var(--tm-surface)"
                  strokeWidth={2}
                />
                <text
                  x={slotX(LOOKUP) + SLOT.w / 2}
                  y={rowY('linear') + 11.5}
                  textAnchor="middle"
                  {...strong}
                >
                  ?
                </text>
              </g>
            </g>
          </g>
          <g className="qwen-layers">
            <PartGlyph part="attention" x={BOX.attention.x + 6} y={BOX.attention.y + 7} />
            {(['linear', 'linear', 'linear', 'sparse'] as const).map((kind, i) => (
              <Layer
                key={i}
                kind={kind}
                x={BOX.attention.x + 26 + i * 17}
                y={BOX.attention.y + 8}
                w={15}
                h={14}
              />
            ))}
          </g>
        </g>
        {PATTERNS.map(({ id, name: model, layers, times }) => (
          <g key={id} className={`side-${id}`}>
            {model && (
              <text x={SIDE_X} y={15} {...name}>
                {model}
              </text>
            )}
            {layers.map((kind, i) => (
              <g key={i} className={`layer-${id}`}>
                <Layer kind={kind} x={SIDE_X + i * 25} y={23} w={22} h={14} />
              </g>
            ))}
            <text
              className={`times-${id}`}
              x={SIDE_X + layers.length * 25 + 2}
              y={34.5}
              {...strong}
            >
              × {times}
            </text>
            {id === 'qwen4' && (
              <text className="side-256" x={SIDE_X} y={61} {...strong} fontSize={14}>
                256 experts
              </text>
            )}
          </g>
        ))}
        <text className="last-128" x={SIDE_X} y={58} {...strong} fontSize={14}>
          last 128 tokens
        </text>
        <text className="never-grows" x={SIDE_X} y={58} {...strong} fontSize={14}>
          fixed-size state
        </text>
        <g className="catch">
          <rect
            className="fourth-ring"
            x={SIDE_X + 73.5}
            y={21.5}
            width={25}
            height={17}
            rx={3}
            {...line}
          />
          <text className="is-lossy" x={SIDE_X} y={51} {...strong}>
            linear: lossy
          </text>
          <text className="is-direct" x={SIDE_X} y={65} {...strong}>
            full: direct access
          </text>
        </g>
        <g className="side-sparse">
          <g className="side-stored">
            <rect
              x={SIDE_X}
              y={5}
              width={SLOT.w}
              height={SLOT.h}
              fill={accent}
              fillOpacity={0.25}
            />
            <text x={SIDE_X + 12} y={16.5} {...strong} fontSize={14}>
              all stored
            </text>
          </g>
          <g className="side-index">
            <rect x={SIDE_X - 0.5} y={47} width={SLOT.w + 1} height={SLOT.h} rx={1.5} {...line} />
            <text x={SIDE_X + 12} y={58.5} {...strong} fontSize={14}>
              index picks
            </text>
          </g>
          <g className="side-read">
            <rect x={SIDE_X} y={26} width={SLOT.w} height={SLOT.h} fill={accent} />
            <text x={SIDE_X + 12} y={37.5} {...strong} fontSize={14}>
              a few read
            </text>
          </g>
        </g>

        {/* qwen-four to hidden-table */}
        <g className="qwen-experts">
          <polygon points={cutCorners(BOX.mlp)} fill="var(--tm-surface)" />
          <polygon
            points={cutCorners(BOX.mlp)}
            fill={pink}
            fillOpacity={0.1}
            stroke={pink}
            strokeWidth={1.5}
          />
          <path d={dots(ALL_DOTS)} fill={pink} fillOpacity={0.4} />
          <path className="dots-all" d={dots(ALL_DOTS)} fill={pink} />
          <path d={dots(ACTIVE_DOTS)} fill="var(--tm-text)" stroke="var(--tm-text)" />
        </g>
        <g className="spec-name">
          <text {...name} fontSize={SPEC_FONT}>
            {SPEC}
          </text>
        </g>
        <g className="says">
          <path
            className="mark-stored"
            d={`M${storedL} 31 H${storedR}`}
            {...DRAWN_LINE}
            stroke="var(--tm-text)"
            strokeWidth={3}
          />
          <path
            className="mark-active"
            d={`M${activeL} 31 H${activeR}`}
            {...DRAWN_LINE}
            stroke="var(--tm-text)"
            strokeWidth={3}
          />
          <text
            className="says-stored"
            x={storedR}
            y={50}
            textAnchor="end"
            {...strong}
            fontSize={14}
          >
            35B core weights
          </text>
          <text className="says-active" x={activeL} y={50} {...strong} fontSize={14}>
            3 billion active
          </text>
        </g>
        <g className="file">
          <g className="file-named">
            <rect
              x={FILE.x}
              y={FILE.y}
              width={fileW(35)}
              height={FILE.h}
              fill="var(--tm-text)"
              fillOpacity={0.15}
            />
            <text x={FILE.x + 8} y={FILE.y + 13} {...strong}>
              35B in the name
            </text>
          </g>
          <rect
            className="file-table"
            x={FILE_X.table}
            y={FILE.y}
            width={fileW(20)}
            height={FILE.h}
            fill={teal}
            fillOpacity={0.35}
            stroke={teal}
            strokeWidth={1.5}
          />
          <g className="file-table-name">
            <PartGlyph part="embedding" x={FILE_X.table + 7} y={FILE.y + 1} />
            <text x={FILE_X.table + 28} y={FILE.y + 13} {...strong}>
              20B table
            </text>
          </g>
          <g className="file-mtp">
            <rect
              x={FILE_X.mtp}
              y={FILE.y}
              width={fileW(2)}
              height={FILE.h}
              fill="var(--tm-text)"
              fillOpacity={0.45}
            />
            <text x={FILE.x + FILE.w} y={64.5} textAnchor="end" {...muted}>
              2B multi-token prediction
            </text>
          </g>
          <rect
            className="file-frame"
            x={FILE.x}
            y={FILE.y}
            width={FILE.w}
            height={FILE.h}
            {...line}
          />
          <text className="file-total" x={FILE.x} y={64.5} {...strong}>
            56.8B in the files
          </text>
        </g>
      </g>
    </svg>
  );
}
