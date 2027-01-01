// Scene 4 — block: attention and MLP side by side, the MLP opened up, the two wired onto the
// residual stream (diagram and code grow together), stamped out 36 times, and counted.
import { useSceneTimeline } from '@teach-me/player';
import {
  BLOCK,
  BLOCK_CODE,
  BLOCK_DIFFS,
  BLOCK_VECTORS,
  BlockCode,
  BlockDiagram,
  DRAWN_LINE,
  DataBadge,
  MONO,
  NumberStrip,
  PARTS,
  PartBox,
  PartGlyph,
  TokenChip,
  VectorStrip,
  narrationCues,
} from '../visuals';
import type { HalfId, PartId } from '../visuals';

const HALVES: readonly HalfId[] = ['attention', 'mlp'];
const { strip: STRIP, streamY: STREAM_Y } = BLOCK;

// two-halves: four tokens, wired across in attention and one by one in the MLP.
const TOKENS = [
  { text: 'bug', id: 9876 },
  { text: 'not', id: 537 },
  { text: 'code', id: 2038 },
  { text: 'it', id: 432 },
];
const LAST = TOKENS.length - 1;
const rowY = (i: number) => 48 + i * 24;
const MID_X = 112;
const OUT_X = 276;
/** Every token takes from itself and the tokens before it; "it" mostly from "bug". */
const WIRES = TOKENS.flatMap((_, to) =>
  Array.from({ length: to + 1 }, (_, from) => ({ from, to, strong: to === LAST && from === 0 })),
);

const WIRE_X = [46, 74, 80, 108] as const;
const wire = (from: number, to: number) => {
  const [a, b, c, d] = WIRE_X;
  const [y0, y1] = [rowY(from) + 8, rowY(to) + 8];
  return `M${a} ${y0} C${b} ${y0} ${c} ${y1} ${d} ${y1}`;
};
/** Point on that curve, t = 0..1. */
const wirePoint = (from: number, to: number, t: number) => {
  const [a, b, c, d] = WIRE_X;
  const u = 1 - t;
  const [w0, w1, w2, w3] = [u ** 3, 3 * u * u * t, 3 * u * t * t, t ** 3];
  return {
    x: a * w0 + b * w1 + c * w2 + d * w3,
    y: (rowY(from) + 8) * (w0 + w1) + (rowY(to) + 8) * (w2 + w3),
  };
};

// mlp-widen, mlp-gate: widths are to scale, 36 units = 4,096 numbers.
const NARROW = STRIP.width;
const WIDE = 3 * NARROW;
const H = 12;
const COL = { up: 82, gate: 238, out: 150 };
const HEADER_MID = 160;
const Y = { in: 23, widen: 39, wide: 65, mul: 104, product: 119, shrink: 135, out: 161 };
const TRAP_H = 22;
const CELLS = 18;
const noise = (seed: number, i: number) => {
  const v = Math.sin(seed * 12.9898 + (i + 1) * 78.233) * 43758.5453;
  return v - Math.floor(v);
};
const CONTENT = Array.from({ length: CELLS }, (_, i) => 0.35 + 0.65 * noise(3, i));
const GATE = Array.from({ length: CELLS }, (_, i) =>
  [0, 3, 4, 8, 10, 13, 14, 17].includes(i) ? 1 : 0,
);
const PRODUCT = CONTENT.map((v, i) => v * (GATE[i] ?? 0));
const widen = (cx: number, y: number) =>
  `${cx - NARROW / 2},${y} ${cx + NARROW / 2},${y} ${cx + WIDE / 2},${y + TRAP_H} ${cx - WIDE / 2},${y + TRAP_H}`;
const shrink = (cx: number, y: number) =>
  `${cx - WIDE / 2},${y} ${cx + WIDE / 2},${y} ${cx + NARROW / 2},${y + TRAP_H} ${cx - NARROW / 2},${y + TRAP_H}`;
const square = (cx: number, y: number) =>
  `${cx - NARROW / 2},${y} ${cx + NARROW / 2},${y} ${cx + NARROW / 2},${y + NARROW / 2} ${cx - NARROW / 2},${y + NARROW / 2}`;
// SiLU, x · sigmoid(x), for x from -5 to 3.
const SILU = { x: 214, y: 88, w: 48, h: 32 };
const silu = Array.from({ length: 33 }, (_, i) => {
  const v = -5 + i / 4;
  return { x: 4 + i * 1.25, y: 25 - (6.8 * v) / (1 + Math.exp(-v)) };
});

// residual, normalize, stamp-out
const CODE = { x: 72, y: 149 };
/** Below its box, right above the plus sign. */
const DIFF_Y = 66;
const NORM_TOY = [
  { id: 'attention', values: [3, 4], cell: 27 },
  { id: 'mlp', values: [30, 40], cell: 27 },
] as const;
const PITCH = 8.5;
const LAYERS = Array.from({ length: 36 }, (_, i) => 7 + i * PITCH);
const MINI = { y: 44, cell: 9, cells: 5, w: 3 };
const MINI_STREAM_Y = 102;

// count-layer: matrices to scale, 32 units = 4,096.
const LAYER = { attention: 41_943_040, mlp: 150_994_944 };
const MATRICES: Record<HalfId, readonly { name: string; x: number; w: number }[]> = {
  attention: [
    { name: 'Q', x: 8, w: 32 },
    { name: 'K', x: 43, w: 8 },
    { name: 'V', x: 54, w: 8 },
    { name: 'O', x: 65, w: 32 },
  ],
  mlp: [
    { name: 'up', x: 8, w: 96 },
    { name: 'gate', x: 108, w: 96 },
    { name: 'down', x: 208, w: 96 },
  ],
};
const MATRIX_Y = { attention: 53, mlp: 125 };

// count-total, mlp-share (outline.md, "Qwen3-8B parameter count").
const TABLE = 151_936 * 4_096;
const LEDGER: readonly { name: string; part?: PartId; calc?: string; sum: number }[] = [
  { name: 'Attention', part: 'attention', calc: '36 × 41,943,040', sum: 36 * LAYER.attention },
  { name: 'MLP', part: 'mlp', calc: '36 × 150,994,944', sum: 36 * LAYER.mlp },
  { name: 'Embedding', part: 'embedding', calc: '151,936 × 4,096', sum: TABLE },
  { name: 'Output', part: 'embedding', calc: '151,936 × 4,096', sum: TABLE },
  // Per layer two norms of 4,096 and 256 for queries and keys, plus the final norm.
  { name: 'Norms', sum: 36 * (2 * 4_096 + 256) + 4_096 },
];
const TOTAL = LEDGER.reduce((sum, r) => sum + r.sum, 0);
const fmt = (n: number) => Math.round(n).toLocaleString('en-US');
const share = (n: number) => `${Math.round((100 * n) / TOTAL)}%`;
const ledgerY = (i: number) => 18 + i * 19;
const BAR = { x: 8, w: 304, y: 152, h: 20, bigY: 64, bigH: 52 };
const slices = LEDGER.map((r, i) => ({
  ...r,
  x: BAR.x + (BAR.w * LEDGER.slice(0, i).reduce((sum, q) => sum + q.sum, 0)) / TOTAL,
  w: (BAR.w * r.sum) / TOTAL,
}));
const mlpMid = (slices[1]?.x ?? 0) + (slices[1]?.w ?? 0) / 2;

export function BlockAnimation() {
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
      seconds = 0.25,
    ) => tl.to(target, { opacity, duration: dur(seg, seconds) }, pos);
    /** Draw a DRAWN_LINE; hidden until it starts, because undrawn lines can leave a dot. */
    const draw = (target: string, seg: string, pos: number, seconds = 0.5, stagger = 0) =>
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

    // two-halves — attention mixes rows; the MLP gives every row its own lane.
    let s = 'two-halves';
    show('.token-in', s, at(s), 0.25, 0.06);
    show('.block-attention', s, at(s), 0.3);
    draw('.wire', s, at(s, 'moves'), 0.6, 0.1);
    show('.strip-mid', s, at(s, 'between', 0.2), 0.3, 0.15);
    show('.between', s, at(s, 'between'), 0.3);
    show('.block-mlp', s, at(s, 'the MLP, works', -0.2), 0.3);
    const lanes = at(s, 'works on');
    draw('.lane', s, lanes, 0.5, 0.25);
    show('.lane-glyph', s, lanes + dur(s, 0.2), 0.25, 0.25);
    show('.strip-out', s, lanes + dur(s, 0.45), 0.25, 0.25);
    show('.alone', s, at(s, 'each token alone'), 0.3);
    show('.network', s, at(s, 'the network call', -0.1), 0.3);
    // One dot per wire into "it", moving along the curves.
    const call = at(s, 'Attention is');
    tl.set('.packet', { opacity: 0 }, 0).set('.packet', { opacity: 1 }, call);
    TOKENS.forEach((_, from) => {
      tl.set(`.packet-${from}`, { attr: { cx: 46, cy: rowY(from) + 8 } }, 0);
      for (let k = 1; k <= 12; k++) {
        const p = wirePoint(from, LAST, k / 12);
        tl.to(
          `.packet-${from}`,
          { attr: { cx: p.x, cy: p.y }, duration: dur(s, 0.1), ease: 'none' },
          call + dur(s, 0.1 * (k - 1)),
        );
      }
    });
    tl.set('.packet', { opacity: 0 }, call + dur(s, 1.25));
    show('.local', s, at(s, 'local compute', -0.1), 0.3);
    tl.fromTo(
      '.lane-pulse',
      { attr: { r: 9 }, opacity: 0 },
      { attr: { r: 11 }, opacity: 1, duration: dur(s, 0.3), yoyo: true, repeat: 1 },
      at(s, 'local compute'),
    );

    // mlp-widen — the vector of "it" goes into two matrices, meets its gate, and shrinks back.
    s = 'mlp-widen';
    fade(['.halves', '.block-attention'], 0, s, at(s), 0.2);
    tl.fromTo(
      '.block-mlp',
      { x: 0 },
      { x: HEADER_MID - 49 - BLOCK.mlp.box.x, duration: dur(s, 0.5), ease },
      at(s, undefined, 0.1),
    );
    tl.set('.mlp-in', { opacity: 0 }, 0).set('.mlp-in', { opacity: 1 }, at(s));
    tl.fromTo(
      '.mlp-in',
      { x: MID_X, y: rowY(LAST) + 2 },
      {
        x: (i: number) => (i ? COL.up : COL.gate) - NARROW / 2,
        y: Y.in,
        duration: dur(s, 0.6),
        ease,
      },
      at(s, undefined, 0.1),
    );
    show('.size-in', s, at(s, undefined, 0.6), 0.2);
    const grow = at(s, "triples the vector's", 0.1);
    show(['.matrix-up', '.matrix-gate'], s, grow, 0.25);
    tl.set('.wide', { opacity: 0 }, 0).set('.wide', { opacity: 1 }, grow + dur(s, 0.2));
    tl.fromTo(
      '.wide-cell',
      { attr: { x: (i: number) => WIDE / 2 - NARROW / 2 + ((i % CELLS) * NARROW) / CELLS } },
      { attr: { x: (i: number) => (i % CELLS) * 6 }, duration: dur(s, 0.6), ease },
      grow + dur(s, 0.2),
    );
    tl.fromTo(
      '.wide-cell',
      { attr: { width: 2 } },
      { attr: { width: 6 }, duration: dur(s, 0.6), ease },
      grow + dur(s, 0.2),
    );
    show('.size-wide', s, at(s, 'width'), 0.25);
    const gate = at(s, 'applies', -0.1);
    show(['.gate-path', '.silu', '.content-path', '.times'], s, gate, 0.25);
    show('.product', s, gate + dur(s, 0.3), 0.2);
    // Cell by cell: what the gate shuts goes pale.
    tl.fromTo(
      '.product-cell',
      { attr: { 'fill-opacity': (i: number) => 0.1 + 0.8 * (CONTENT[i] ?? 0) } },
      {
        attr: { 'fill-opacity': (i: number) => 0.1 + 0.8 * (PRODUCT[i] ?? 0) },
        duration: dur(s, 0.3),
        stagger: dur(s, 0.025),
      },
      gate + dur(s, 0.45),
    );
    show('.matrix-down', s, at(s, 'shrinks', -0.1), 0.25);
    tl.set('.mlp-out', { opacity: 0 }, 0)
      .fromTo(
        '.mlp-out',
        { y: Y.out - 14 },
        { y: Y.out, duration: dur(s, 0.35), ease: 'power2.out' },
        at(s, 'shrinks', 0.15),
      )
      .to('.mlp-out', { opacity: 1, duration: dur(s, 0.2) }, at(s, 'shrinks', 0.2));
    show('.size-out', s, at(s, 'back', -0.1), 0.2);

    // mlp-gate — take the gate away, and what is left folds into one matrix.
    s = 'mlp-gate';
    show(['.silu-ring', '.silu-dot'], s, at(s), 0.2);
    show('.curve-note', s, at(s, 'nonlinear', -0.2), 0.25);
    const trace = at(s, 'gate is');
    const traceStep = (at(s, 'Without', -0.2) - trace) / silu.length;
    silu.forEach((p, i) =>
      tl.to(
        '.silu-dot',
        { attr: { cx: SILU.x + p.x, cy: SILU.y + p.y }, duration: traceStep, ease: 'none' },
        trace + i * traceStep,
      ),
    );
    const cut = at(s, 'Without');
    fade(['.gate-column', '.product', '.content-path', '.times', '.size-wide'], 0, s, cut, 0.3);
    fade(['.size-out', '.size-in'], 0, s, cut, 0.2);
    show('.name-x', s, at(s, 'stacked', -0.1), 0.3);
    tl.set('.shrink-column', { x: 0, y: 0 }, 0).to(
      '.shrink-column',
      {
        x: COL.up - COL.out,
        y: Y.wide + H + 3 - Y.shrink,
        duration: dur(s, 0.7),
        ease,
      },
      cut + dur(s, 0.3),
    );
    // With the lower half empty now, what is left moves to the middle.
    tl.fromTo('.inside', { y: 0 }, { y: 26, duration: dur(s, 0.7), ease }, cut + dur(s, 0.3));
    show('.stacked-code', s, at(s, 'stacked', -0.1), 0.3);
    const fold = at(s, 'collapse', -0.1);
    const merge = { duration: dur(s, 0.7), ease };
    fade(['.wide-content', '.matrix-name'], 0, s, fold, 0.2);
    tl.fromTo(
      '.up-shape',
      { attr: { points: widen(COL.up, Y.widen) } },
      { attr: { points: square(COL.up, Y.widen) }, ...merge },
      fold + dur(s, 0.15),
    );
    // In the moved column's own coordinates; ends right below the other half of the square.
    tl.fromTo(
      '.down-shape',
      { attr: { points: shrink(COL.out, Y.shrink) } },
      { attr: { points: square(COL.out, Y.shrink) }, ...merge },
      fold + dur(s, 0.15),
    );
    tl.to('.shrink-column', { y: Y.widen + NARROW / 2 - Y.shrink, ...merge }, fold + dur(s, 0.15));
    tl.to('.mlp-out', { y: Y.shrink + NARROW / 2 + 3, ...merge }, fold + dur(s, 0.15));
    show('.fused', s, fold + dur(s, 0.85), 0.15);
    show('.folded-code', s, at(s, 'into a', -0.1), 0.3);
    show('.one-matrix', s, at(s, 'single'), 0.3);

    // residual — both boxes return, now beside the stream; what they output is added to it.
    s = 'residual';
    fade('.inside', 0, s, at(s), 0.2);
    tl.to('.block-mlp', { x: 0, duration: dur(s, 0.5), ease }, at(s));
    fade('.block-attention', 1, s, at(s, undefined, 0.2), 0.3);
    draw('.block-stream', s, at(s, undefined, 0.1), 0.7);
    show('.block-x-0', s, at(s, undefined, 0.2), 0.25);
    HALVES.forEach((id, i) => {
      const start = i === 0 ? at(s, 'adds its', -0.2) : at(s, 'instead', -0.1);
      show(`.block-up-${id}`, s, start, 0.25);
      tl.set(`.copy-${id}`, { opacity: 0 }, 0)
        .set(`.copy-${id}`, { opacity: 1 }, start + dur(s, 0.1))
        .fromTo(
          `.copy-${id}`,
          { y: STREAM_Y - 34 },
          { y: 12, duration: dur(s, 0.45), ease: 'power1.in' },
          start + dur(s, 0.1),
        )
        .set(`.copy-${id}`, { opacity: 0 }, start + dur(s, 0.55));
      show([`.block-down-${id}`, `.block-plus-${id}`], s, start + dur(s, 0.45), 0.2);
      tl.set(`.diff-${id}`, { opacity: 0 }, 0)
        .set(`.diff-${id}`, { opacity: 1 }, start + dur(s, 0.55))
        .fromTo(
          `.diff-${id}`,
          { y: 12 },
          { y: DIFF_Y, duration: dur(s, 0.45), ease: 'power1.out' },
          start + dur(s, 0.55),
        );
      show(`.block-x-${i + 1}`, s, start + dur(s, 1), 0.25);
    });
    show('.diff-name', s, at(s, 'diffs', -0.1), 0.25);
    tl.set('.code-norm', { opacity: 0 }, 0).set('.code-arg', { x: -6 * BLOCK_CODE.char }, 0);
    show('.block-code-attention', s, at(s, 'Layers submit', -0.1), 0.3);
    show('.block-code-mlp', s, at(s, 'Layers submit', 0.2), 0.3);
    show('.keep-x', s, at(s, "don't rewrite"), 0.3);
    show('.straight', s, at(s, 'That helps', 0.1), 0.3);
    const back = at(s, 'That helps', 0.2);
    tl.set('.signal', { opacity: 0 }, 0)
      .set('.signal', { opacity: 1 }, back)
      .fromTo(
        '.signal',
        { x: 314 },
        { x: 0, duration: at(s, 'trainable', 0.4) - back, ease: 'none' },
        back,
      )
      .set('.signal', { opacity: 0 }, at(s, 'trainable', 0.4));

    // normalize — the norm goes into the diagram and into the code at the same time.
    s = 'normalize';
    fade(['.straight', '.keep-x', '.diff'], 0, s, at(s), 0.2);
    show(['.block-norm-attention', '.block-norm-mlp'], s, at(s, undefined, 0.15), 0.3);
    tl.to('.code-arg', { x: 0, duration: dur(s, 0.35), ease }, at(s, undefined, 0.1));
    fade('.code-norm', 1, s, at(s, undefined, 0.45), 0.25);
    show(['.size-before', '.toy-badge'], s, at(s, 'the vector', -0.2), 0.3, 0.15);
    show('.size-after', s, at(s, 'rescaled'), 0.3);
    show('.same-size', s, at(s, 'standard'), 0.3);

    // stamp-out — each line of code lights up with its half, then 36 blocks share one stream.
    s = 'stamp-out';
    fade(['.size-before', '.size-after', '.toy-badge', '.same-size'], 0, s, at(s), 0.2);
    const parts = (id: HalfId) => [
      `.block-${id}`,
      `.block-up-${id}`,
      `.block-down-${id}`,
      `.block-norm-${id}`,
      `.block-plus-${id}`,
      `.block-code-${id}`,
    ];
    fade(parts('mlp'), 0.2, s, at(s, undefined, 0.2), 0.3);
    const second = at(s, 'in two');
    fade(parts('attention'), 0.2, s, second, 0.3);
    fade(parts('mlp'), 1, s, second, 0.3);
    const all = at(s, 'code', -0.1);
    fade(parts('attention'), 1, s, all, 0.25);
    const stamp = at(s, 'Repeat', -0.25);
    tl.set('.the-block', { x: 0, y: 0, scale: 1, svgOrigin: '0 0' }, 0).to(
      '.the-block',
      { x: 7, y: MINI.y + 14, scale: 0.1, duration: dur(s, 0.5), ease: 'power2.in' },
      stamp,
    );
    fade('.the-block', 0, s, stamp + dur(s, 0.35), 0.15);
    show('.mini-stream', s, stamp + dur(s, 0.35), 0.2);
    show('.mini', s, stamp + dur(s, 0.45), 0.15, 0.025);
    show('.times-36', s, at(s, 'thirty-six'), 0.3);
    tl.set('.code', { x: 0 }, 0).to(
      '.code',
      { x: 2 * BLOCK_CODE.char, duration: dur(s, 0.4), ease },
      stamp + dur(s, 0.2),
    );
    show('.loop', s, stamp + dur(s, 0.4), 0.3);
    tl.fromTo(
      '.mini-cell',
      { attr: { 'fill-opacity': 0.5 } },
      {
        attr: {
          'fill-opacity': (i: number) => 0.25 + 0.75 * noise(5, i),
        },
        duration: dur(s, 0.3),
        stagger: (i: number) => Math.floor(i / (2 * MINI.cells)) * dur(s, 0.025),
      },
      at(s, 'different', -0.1),
    );
    show('.weights-note', s, at(s, 'different'), 0.3);

    // The vector passes all 36 on the shared stream.
    show('.traveller', s, at(s, 'thirty-six', -0.2), 0.2);
    tl.fromTo(
      '.traveller',
      { x: 4 },
      { x: 280, duration: at(s, 'weights', 0.3) - at(s, 'thirty-six'), ease: 'none' },
      at(s, 'thirty-six'),
    );

    fade(['.code', '.loop'], 0, s, at(s, 'A final'));
    show('.readout-code', s, at(s, 'normalization', 0.25));

    // count-layer — matrices drawn to scale from two config values.
    s = 'count-layer';
    fade(['.readout-code', '.times-36', '.weights-note', '.traveller'], 0, s, at(s), 0.2);
    tl.to('.mini', { opacity: (i: number) => (i === 0 ? 1 : 0.2), duration: dur(s, 0.3) }, at(s));
    show('.count-one', s, at(s, undefined, 0.2), 0.25);
    fade('.stack', 0, s, at(s, 'Attention:', -0.4), 0.25);
    show('.config', s, at(s, 'straight', -0.3), 0.3, 0.3);
    HALVES.forEach((id) => {
      const start = id === 'attention' ? at(s, 'Attention:', -0.1) : at(s, 'MLP:', -0.1);
      show(`.count-box-${id}`, s, start, 0.25);
      tl.set(`.count-matrix-${id}`, { opacity: 0 }, 0).set(
        `.count-matrix-${id}`,
        { opacity: 1, stagger: dur(s, 0.18) },
        start + dur(s, 0.2),
      );
      tl.fromTo(
        `.count-rect-${id}`,
        { attr: { width: 0 } },
        {
          attr: { width: (i: number) => MATRICES[id][i]?.w ?? 0 },
          duration: dur(s, 0.35),
          stagger: dur(s, 0.18),
          ease: 'power2.out',
        },
        start + dur(s, 0.2),
      );
      show(`.count-name-${id}`, s, start + dur(s, 0.45), 0.15, 0.18);
      show(`.count-calc-${id}`, s, start + dur(s, 0.5), 0.3);
      show(`.count-sum-${id}`, s, start + dur(s, 1), 0.3);
    });
    show('.to-scale', s, at(s, 'fifty-one'), 0.3);

    // count-total — a ledger whose lines feed the bar and the running total.
    s = 'count-total';
    fade('.count', 0, s, at(s), 0.2);
    show('.ledger-total', s, at(s, undefined, 0.2), 0.25);
    const cues = [
      at(s, undefined, 0.25),
      at(s, undefined, 0.85),
      at(s, 'the embedding'),
      at(s, 'the output'),
      at(s, 'a few'),
    ];
    let before = 0;
    LEDGER.forEach((row, i) => {
      const t = cues[i] ?? 0;
      const from = before;
      show(`.ledger-${i}`, s, t, 0.25);
      tl.fromTo(
        `.slice-${i}`,
        { attr: { width: 0 } },
        { attr: { width: slices[i]?.w ?? 0 }, duration: dur(s, 0.5), ease: 'none' },
        t,
      );
      for (let k = 1; k <= 8; k++)
        tl.set(
          '.running',
          { textContent: fmt(from + (row.sum * k) / 8) },
          t + dur(s, (0.5 * k) / 8),
        );
      before += row.sum;
    });
    // The voice pauses for effect before the total.
    show('.total-line', s, at(s, 'eight point', 0.8), 0.25);
    show('.published', s, at(s, 'Exactly'), 0.3);

    // mlp-share — the bar grows up and gets its labels.
    s = 'mlp-share';
    fade('.ledger', 0, s, at(s), 0.2);
    tl.fromTo(
      '.slice',
      { attr: { y: BAR.y, height: BAR.h } },
      {
        attr: { y: BAR.bigY, height: BAR.bigH },
        duration: dur(s, 0.6),
        ease,
        immediateRender: false,
      },
      at(s, undefined, 0.15),
    );
    show('.share-total', s, at(s, undefined, 0.4), 0.3);
    show('.share-mlp', s, at(s, 'of the model'), 0.3);
    show('.share-attention', s, at(s, 'Attention gets', -0.2), 0.3);
    show('.paper', s, at(s, 'the famous'), 0.3);
    show('.share-embedding', s, at(s, 'The MLP gets', -0.4), 0.3);
    show('.mlp-billions', s, at(s, 'the parameters', -0.1), 0.3);
    show('.slice-ring', s, at(s, 'the parameters', -0.1), 0.3);
  });

  const accent = 'var(--tm-accent)';
  const pink = PARTS.mlp.color;
  const muted = { fontSize: 12, fill: 'var(--tm-muted)' } as const;
  const strong = { fontSize: 12, fontWeight: 600, fill: 'var(--tm-text)' } as const;
  const code = { fontSize: 12, fontFamily: MONO, fill: 'var(--tm-text)' } as const;
  const big = { ...strong, fontSize: 20, fontWeight: 700 } as const;
  const plain = { fill: 'none', stroke: 'var(--tm-text)', strokeWidth: 1.5 } as const;
  const matrix = { fill: pink, fillOpacity: 0.3, stroke: pink, strokeWidth: 1.5 } as const;

  /** 18 cells that can spread out from the narrow vector's width. */
  const wideStrip = (values: readonly number[]) =>
    values.map((v, i) => (
      <rect
        key={i}
        className="wide-cell"
        x={i * 6}
        width={6}
        height={H}
        fill={accent}
        fillOpacity={0.1 + 0.8 * v}
      />
    ));

  return (
    <svg
      ref={ref}
      viewBox="0 0 320 180"
      role="img"
      aria-label={
        'One transformer block. Attention connects tokens; the MLP works on each token alone: it ' +
        'widens the vector from 4,096 to 12,288 numbers, multiplies by a gate and shrinks it back. ' +
        'Both halves branch off the residual stream after a norm and are added back to it: ' +
        'x = x + attn(norm1(x)), then x = x + mlp(norm2(x)), repeated 36 times. Per layer, attention ' +
        'has 41.9 million parameters and the MLP 151.0 million. With the embedding, the output ' +
        'matrix and the norms that makes 8,190,735,360: MLP 66 percent, attention 18 percent, ' +
        'embedding and output 15 percent, rounded.'
      }
    >
      <g aria-hidden="true">
        {/* two-halves */}
        <g className="halves">
          {WIRES.map(({ from, to, strong: main }) => (
            <path
              key={`${from}-${to}`}
              className="wire"
              d={wire(from, to)}
              {...DRAWN_LINE}
              stroke={PARTS.attention.color}
              strokeWidth={main ? 4 : 1.5}
              strokeOpacity={main ? 1 : 0.65}
            />
          ))}
          {TOKENS.map((t, i) => (
            <circle
              key={t.id}
              className={`packet packet-${i}`}
              cx={46}
              cy={rowY(i) + 8}
              r={3.5}
              fill="var(--tm-text)"
            />
          ))}
          {TOKENS.map((t, i) => (
            <g key={t.id}>
              <g className="token-in">
                <TokenChip text={t.text} x={5} y={rowY(i)} />
              </g>
              <g className="strip-mid">
                <VectorStrip
                  x={MID_X}
                  y={rowY(i) + 2}
                  width={NARROW}
                  height={H}
                  seed={t.id}
                  cells={6}
                />
              </g>
              <path
                className="lane"
                d={`M152 ${rowY(i) + 8} H272`}
                {...DRAWN_LINE}
                stroke={pink}
                strokeWidth={2}
              />
              <g className="lane-glyph">
                <circle cx={212} cy={rowY(i) + 8} r={10} fill="var(--tm-surface)" />
                <PartGlyph part="mlp" x={204} y={rowY(i)} />
              </g>
              <circle
                className="lane-pulse"
                cx={212}
                cy={rowY(i) + 8}
                r={9}
                fill="none"
                stroke={pink}
                strokeWidth={2}
              />
              <g className="strip-out">
                <VectorStrip
                  x={OUT_X}
                  y={rowY(i) + 2}
                  width={NARROW}
                  height={H}
                  seed={t.id + 7}
                  cells={6}
                />
              </g>
            </g>
          ))}
          <text className="between" x={77} y={155} textAnchor="middle" {...muted}>
            between tokens
          </text>
          <text className="alone" x={231} y={155} textAnchor="middle" {...muted}>
            each token alone
          </text>
          <text className="network" x={77} y={173} textAnchor="middle" {...strong} fontSize={15}>
            network call
          </text>
          <text className="local" x={231} y={173} textAnchor="middle" {...strong} fontSize={15}>
            local compute
          </text>
        </g>

        {/* mlp-widen, mlp-gate */}
        <g className="inside">
          <text
            className="size-in"
            x={COL.up - NARROW / 2 - 6}
            y={Y.in + 10}
            textAnchor="end"
            {...code}
          >
            4,096
          </text>
          <g className="matrix-up">
            <polygon className="up-shape" points={widen(COL.up, Y.widen)} {...matrix} />
            <text
              className="matrix-name"
              x={COL.up}
              y={Y.widen + 15}
              textAnchor="middle"
              {...code}
              fontWeight={600}
            >
              up
            </text>
          </g>
          <g className="wide-content">
            <g className="wide" transform={`translate(${COL.up - WIDE / 2} ${Y.wide})`}>
              {wideStrip(CONTENT)}
            </g>
          </g>
          <text className="size-wide" x={COL.up - WIDE / 2} y={Y.wide + H + 14} {...code}>
            12,288
          </text>
          <path
            className="content-path"
            d={`M${COL.up} ${Y.wide + H + 2} V${Y.mul} H${COL.out - 8}`}
            {...plain}
          />
          <g className="gate-column">
            <g className="mlp-in">
              <VectorStrip width={NARROW} height={H} seed={432} cells={6} />
            </g>
            <g className="matrix-gate">
              <polygon points={widen(COL.gate, Y.widen)} {...matrix} />
              <text x={COL.gate} y={Y.widen + 15} textAnchor="middle" {...code} fontWeight={600}>
                gate
              </text>
            </g>
            <g className="wide" transform={`translate(${COL.gate - WIDE / 2} ${Y.wide})`}>
              {wideStrip(GATE)}
            </g>
            <path
              className="gate-path"
              d={`M${COL.gate} ${Y.wide + H + 2} V${SILU.y} M${SILU.x} ${Y.mul} H${COL.out + 8}`}
              {...plain}
            />
            <g className="silu">
              <rect
                x={SILU.x}
                y={SILU.y}
                width={SILU.w}
                height={SILU.h}
                fill="var(--tm-surface)"
                stroke="var(--tm-text)"
              />
              <path
                d={`M${SILU.x + 4} ${SILU.y + 25} h40`}
                stroke="var(--tm-muted)"
                strokeWidth={0.75}
              />
              <path
                d={`M${silu.map((p) => `${SILU.x + p.x} ${SILU.y + p.y}`).join(' L')}`}
                fill="none"
                stroke={pink}
                strokeWidth={2.5}
              />
            </g>
            <rect
              className="silu-ring"
              x={SILU.x - 2}
              y={SILU.y - 2}
              width={SILU.w + 4}
              height={SILU.h + 4}
              {...plain}
              strokeWidth={2.5}
            />
            <circle
              className="silu-dot"
              cx={SILU.x + 4}
              cy={SILU.y + 25}
              r={3.5}
              fill="var(--tm-text)"
            />
            <g className="curve-note">
              <text x={SILU.x + 14} y={139} {...strong}>
                SiLU: a curve,
              </text>
              <text x={SILU.x + 14} y={154} {...strong}>
                not a line
              </text>
            </g>
          </g>
          <g className="mlp-in">
            <VectorStrip width={NARROW} height={H} seed={432} cells={6} />
          </g>
          <g className="times">
            <circle
              cx={COL.out}
              cy={Y.mul}
              r={8}
              fill="var(--tm-surface)"
              stroke="var(--tm-text)"
              strokeWidth={1.5}
            />
            <path
              d={`M${COL.out - 3.5} ${Y.mul - 3.5} l7 7 m0 -7 l-7 7`}
              {...plain}
              strokeWidth={2}
            />
          </g>
          <g className="product">
            <g transform={`translate(${COL.out - WIDE / 2} ${Y.product})`}>
              {PRODUCT.map((_, i) => (
                <rect
                  key={i}
                  className="product-cell"
                  x={i * 6}
                  width={6}
                  height={H}
                  fill={accent}
                />
              ))}
              <rect width={WIDE} height={H} fill="none" stroke={accent} strokeWidth={0.75} />
            </g>
          </g>
          <g className="shrink-column">
            <g className="matrix-down">
              <polygon className="down-shape" points={shrink(COL.out, Y.shrink)} {...matrix} />
              <text
                className="matrix-name"
                x={COL.out}
                y={Y.shrink + 15}
                textAnchor="middle"
                {...code}
                fontWeight={600}
              >
                down
              </text>
            </g>
            <g transform={`translate(${COL.out - NARROW / 2} 0)`}>
              <g className="mlp-out">
                <VectorStrip width={NARROW} height={H} seed={439} cells={6} />
              </g>
            </g>
          </g>
          <text className="size-out" x={COL.out + NARROW / 2 + 6} y={Y.out + 10} {...code}>
            4,096
          </text>
          {['var(--tm-surface)', pink].map((fill) => (
            <rect
              key={fill}
              className="fused"
              x={COL.up - NARROW / 2}
              y={Y.widen}
              width={NARROW}
              height={NARROW}
              {...matrix}
              fill={fill}
              fillOpacity={fill === pink ? matrix.fillOpacity : 1}
            />
          ))}
          <text
            className="name-x"
            x={COL.up - NARROW / 2 - 8}
            y={Y.in + 10}
            textAnchor="end"
            {...code}
            fontSize={14}
          >
            x
          </text>
          <text className="stacked-code" x={150} y={66} {...code} fontSize={14}>
            down @ (up @ x)
          </text>
          <text className="folded-code" x={150} y={87} {...code} fontSize={14}>
            = (down @ up) @ x
          </text>
          <text className="one-matrix" x={150} y={116} {...big}>
            one matrix
          </text>
        </g>

        {/* residual, normalize, stamp-out */}
        <g className="keep-x">
          {[0, 1].map((i) => (
            <rect
              key={i}
              x={CODE.x + 4 * BLOCK_CODE.char - 3}
              y={CODE.y - 12 + i * BLOCK_CODE.line}
              width={3 * BLOCK_CODE.char + 6}
              height={16}
              rx={3}
              fill={accent}
              fillOpacity={0.2}
              stroke={accent}
              strokeWidth={1.25}
            />
          ))}
        </g>
        <g className="the-block">
          <BlockDiagram>
            <circle className="signal" cy={STREAM_Y} r={5} fill="var(--tm-text)" />
            {HALVES.map((id) => (
              <g key={id}>
                <g transform={`translate(${BLOCK[id].up - NARROW / 2} 0)`}>
                  <g className={`copy-${id}`}>
                    <VectorStrip
                      {...STRIP}
                      seed={0}
                      values={BLOCK_VECTORS[id === 'attention' ? 0 : 1] ?? []}
                    />
                  </g>
                </g>
                <g className="diff" transform={`translate(${BLOCK[id].down - NARROW / 2} 0)`}>
                  <g className={`diff-${id}`}>
                    <VectorStrip {...STRIP} seed={0} values={BLOCK_DIFFS[id]} />
                  </g>
                  <text className="diff-name" x={-5} y={DIFF_Y + 12} textAnchor="end" {...strong}>
                    diff
                  </text>
                </g>
              </g>
            ))}
          </BlockDiagram>
          {NORM_TOY.map(({ id, values, cell }) => (
            <g key={id}>
              <g className="size-before">
                <NumberStrip
                  x={BLOCK[id].up + 7}
                  y={78}
                  values={values}
                  max={40}
                  cellWidth={cell}
                  height={15}
                />
              </g>
              <g className="size-after">
                <NumberStrip
                  x={BLOCK[id].up + 7}
                  y={40}
                  values={[0.8, 1.1]}
                  max={40}
                  cellWidth={cell}
                  height={15}
                />
              </g>
            </g>
          ))}
        </g>
        <text className="straight" x={160} y={128} textAnchor="middle" {...strong}>
          training signal: a straight way back
        </text>
        <text className="same-size" x={8} y={128} {...strong}>
          any size in, same size out
        </text>
        <DataBadge className="toy-badge" kind="toy" x={232} y={115} />
        <g className="code">
          <BlockCode x={CODE.x} y={CODE.y} />
        </g>
        <text className="loop" x={CODE.x} y={CODE.y - BLOCK_CODE.line} {...code} fontSize={14}>
          for block in blocks:
        </text>
        <g className="readout-code" {...code} fontSize={14}>
          <text x={40} y={137}>
            last = final_norm(x[-1])
          </text>
          <text x={40} y={160}>
            logits = output(last)
          </text>
        </g>
        <g className="stack">
          <text className="times-36" x={8} y={28} {...big}>
            × 36
          </text>
          <text className="weights-note" x={312} y={28} textAnchor="end" {...strong} fontSize={14}>
            different weights in each
          </text>
          <path
            className="mini-stream"
            d={`M0 ${MINI_STREAM_Y} H320`}
            stroke={accent}
            strokeWidth={6}
          />
          <g className="traveller">
            <VectorStrip
              y={MINI_STREAM_Y - STRIP.height / 2}
              {...STRIP}
              seed={0}
              values={BLOCK_VECTORS[0] ?? []}
            />
          </g>
          <text className="count-one" x={7} y={130} {...strong} fontSize={14}>
            count one of the 36
          </text>
          {LAYERS.map((x, l) => (
            <g key={l} className="mini">
              {HALVES.map((id, h) => (
                <g key={id} fill={PARTS[id].color} stroke={PARTS[id].color}>
                  {Array.from({ length: MINI.cells }, (_, c) => (
                    <rect
                      key={c}
                      className="mini-cell"
                      x={x + h * (MINI.w + 0.4)}
                      y={MINI.y + c * MINI.cell}
                      width={MINI.w}
                      height={MINI.cell}
                      stroke="none"
                    />
                  ))}
                </g>
              ))}
            </g>
          ))}
        </g>

        {/* count-layer */}
        <g className="count">
          <text className="config" x={6} y={14} {...code}>
            hidden_size: 4096
          </text>
          <text className="config" x={140} y={14} {...code}>
            intermediate_size: 12288
          </text>
          {HALVES.map((id) => {
            const y = MATRIX_Y[id];
            return (
              <g key={id}>
                <PartBox
                  className={`count-box-${id}`}
                  part={id}
                  x={8}
                  y={y - 31}
                  width={id === 'mlp' ? 66 : 94}
                  height={26}
                />
                {MATRICES[id].map(({ name, x, w }) => (
                  <g key={name} className={`count-matrix-${id}`}>
                    <rect
                      className={`count-rect-${id}`}
                      x={x}
                      y={y}
                      width={w}
                      height={32}
                      fill={PARTS[id].color}
                      fillOpacity={0.3}
                      stroke={PARTS[id].color}
                      strokeWidth={1.25}
                    />
                    <text
                      className={`count-name-${id}`}
                      x={x + w / 2}
                      y={y + 20}
                      textAnchor="middle"
                      {...code}
                      fontWeight={600}
                    >
                      {name}
                    </text>
                  </g>
                ))}
                <text className={`count-sum-${id}`} x={312} y={y - 11} textAnchor="end" {...big}>
                  {(LAYER[id] / 1e6).toFixed(1)}M
                </text>
              </g>
            );
          })}
          <g className="count-calc-attention">
            <text x={110} y={67} {...code}>
              Q, O: 2 × 4,096 × 4,096
            </text>
            <text x={110} y={82} {...code}>
              K, V: 2 × 4,096 × 1,024
            </text>
          </g>
          <text className="count-calc-mlp" x={84} y={111} {...code}>
            3 × 4,096 × 12,288
          </text>
          <text className="to-scale" x={8} y={174} {...muted}>
            per layer, areas to scale
          </text>
        </g>

        {/* count-total, mlp-share */}
        <g className="ledger">
          {LEDGER.map(({ name, part, calc, sum }, i) => (
            <g key={name} className={`ledger-${i}`}>
              {part && <PartGlyph part={part} x={8} y={ledgerY(i) - 12} />}
              <text x={27} y={ledgerY(i)} {...strong}>
                {name}
              </text>
              {calc && (
                <text x={211} y={ledgerY(i)} textAnchor="end" {...code} fill="var(--tm-muted)">
                  {calc}
                </text>
              )}
              <text x={312} y={ledgerY(i)} textAnchor="end" {...code}>
                {fmt(sum)}
              </text>
            </g>
          ))}
          <g className="ledger-total">
            <path d="M8 101 H312" {...plain} />
            <text
              className="running"
              x={312}
              y={121}
              textAnchor="end"
              {...code}
              fontSize={16}
              fontWeight={700}
            >
              0
            </text>
          </g>
          <text className="total-line" x={8} y={122} {...big}>
            8.19 billion
          </text>
          <text className="published" x={312} y={141} textAnchor="end" {...strong}>
            ✓ exactly the published count
          </text>
        </g>
        {slices.map(({ name, part, x, w }, i) => (
          <rect
            key={name}
            className={`slice slice-${i}`}
            x={x}
            y={BAR.y}
            width={w}
            height={BAR.h}
            fill={part ? PARTS[part].color : 'var(--tm-text)'}
            fillOpacity={0.4}
            stroke={part ? PARTS[part].color : 'none'}
            strokeWidth={1.25}
          />
        ))}
        <text className="share-total" x={312} y={24} textAnchor="end" {...big}>
          8.19 billion
        </text>
        <g className="share-mlp">
          <PartGlyph part="mlp" x={mlpMid - 62} y={82} />
          <text x={mlpMid - 40} y={95} {...strong} fontSize={14}>
            MLP
          </text>
          <text x={mlpMid + 2} y={99} {...big} fontSize={28}>
            {share(36 * LAYER.mlp)}
          </text>
        </g>
        <rect
          className="slice-ring"
          x={slices[1]?.x}
          y={BAR.bigY}
          width={slices[1]?.w}
          height={BAR.bigH}
          {...plain}
          strokeWidth={2.5}
        />
        <g className="share-attention">
          <PartGlyph part="attention" x={BAR.x + 20} y={82} />
          <text x={8} y={132} {...strong}>
            Attention
          </text>
          <text x={8} y={153} {...big}>
            {share(36 * LAYER.attention)}
          </text>
        </g>
        <g className="paper">
          <path d="M20 62 V52" {...plain} />
          <text x={8} y={48} {...strong}>
            “Attention Is All You Need”
          </text>
        </g>
        <text
          className="mlp-billions"
          x={mlpMid - 26}
          y={153}
          textAnchor="middle"
          {...strong}
          fontSize={15}
        >
          5.4 billion
        </text>
        <g className="share-embedding">
          <PartGlyph part="embedding" x={269} y={82} />
          <PartGlyph part="embedding" x={292} y={82} />
          <text x={312} y={132} textAnchor="end" {...strong}>
            Embedding + output
          </text>
          <text x={312} y={153} textAnchor="end" {...big}>
            {share(2 * TABLE)}
          </text>
          <text x={312} y={173} textAnchor="end" {...muted}>
            shares are rounded
          </text>
        </g>
      </g>
    </svg>
  );
}
