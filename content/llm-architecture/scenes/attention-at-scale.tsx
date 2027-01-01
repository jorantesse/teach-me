// Scene 3 — attention-at-scale: heads, positions, cache. One picture is handed on throughout: scene
// 2's grid becomes head 1 of 32 and returns with real weights; its "bug" and "it" move to the RoPE
// dial, then label two columns of the KV cache, whose newest column opens into 32 heads.
import { useSceneTimeline } from '@teach-me/player';
import {
  AttentionGrid,
  BADGE_W,
  DRAWN_LINE,
  DataBadge,
  MONO,
  PARTS,
  PROMPT,
  TokenChip,
  VectorStrip,
  chipRow,
  chipWidth,
  narrationCues,
} from '../visuals';

const BUG = 1;
const NOT = 3;
const IT = 8;

// Layer 12, head 1 (zero-based), measured; see outline.md, "Reference data".
const HEAD = [
  [1.0],
  [0.99, 0.01],
  [0.69, 0.29, 0.02],
  [0.55, 0.39, 0.03, 0.02],
  [0.9, 0.07, 0.01, 0.01, 0.02],
  [0.95, 0.02, 0.0, 0.0, 0.01, 0.01],
  [0.87, 0.01, 0.0, 0.0, 0.01, 0.09, 0.03],
  [0.31, 0.32, 0.05, 0.09, 0.13, 0.03, 0.06, 0.01],
  [0.09, 0.74, 0.06, 0.02, 0.03, 0.01, 0.04, 0.01, 0.0],
  [0.93, 0.01, 0.0, 0.0, 0.0, 0.0, 0.03, 0.01, 0.01, 0.0],
  [0.94, 0.01, 0.0, 0.0, 0.0, 0.0, 0.02, 0.0, 0.01, 0.0, 0.0],
  [0.89, 0.02, 0.0, 0.0, 0.01, 0.05, 0.01, 0.0, 0.0, 0.0, 0.0, 0.0],
];
const percent = (v: number) => `${Math.round(v * 100)}%`;

// Heads: the grid (as in scene 2) shrinks into tile 1 of 32.
const GRID = { x: 37, y: 34, cell: 12, size: 144 };
const PANEL_X = 190;
const TILE = 22;
const HEADS = Array.from({ length: 32 }, (_, i) => ({
  x: 8 + (i % 8) * 24,
  y: 8 + Math.floor(i / 8) * 24,
}));
const REAL = 1;
const real = HEADS[REAL] ?? { x: 0, y: 0 };
/** The lower triangle of an `n` × `n` grid, diagonal included. */
const stairs = (n: number, cell: number) =>
  `M0 0 ${Array.from({ length: n }, (_, i) => `H${(i + 1) * cell} V${(i + 1) * cell}`).join(' ')} H0 Z`;
const STAIRS = stairs(12, TILE / 12);
const CONCAT = { x: 8, y: 110, w: 192, cell: 6, h: 11 };
const BAR_W = 76;

// Positions: a toy dial, 10° per position, counterclockwise from the right.
const CHIPS_Y = 4;
const promptX = chipRow(
  PROMPT.map((t) => t.text),
  8,
);
const chipW = (i: number) => chipWidth(PROMPT[i]?.text ?? '');
const chipX = (i: number) => promptX[i] ?? 0;
const DIAL = { x: 84, y: 108, r: 62 };
const STEP = 10;
const polar = (deg: number, r: number) => {
  const a = (deg * Math.PI) / 180;
  return { x: r * Math.cos(a), y: -r * Math.sin(a) };
};
const scoreAt = (deg: number) => `q·k = ${Math.cos((deg * Math.PI) / 180).toFixed(2)}`;
const wedge = [BUG, IT].map((p) => polar(p * STEP, 24));
const wedgeLabel = polar(((BUG + IT) / 2) * STEP, 39);
const DIAL_X = 172;

// Cache: 12 prompt columns, a gap, the 11 most recent ones, and the new one.
const COL = { w: 9, pitch: 11, k: 64, v: 86, h: 20 };
const COLS = Array.from({ length: 23 }, (_, i) => 22 + i * COL.pitch + (i < 12 ? 0 : 14));
const NEW_X = 292;
const colMid = (i: number) => (COLS[i] ?? 0) + COL.w / 2;
const GAUGE = { x: 52, y: 146, w: 260, h: 16 };

// Cache size: 36 layers × 2 (K, V) × heads × 128 numbers × 2 bytes.
const kibPerToken = (kvHeads: number) => (36 * 2 * kvHeads * 128 * 2) / 1024;
const FULL_CONTEXT = 40960;
const gib = (kvHeads: number) => (kibPerToken(kvHeads) * FULL_CONTEXT) / 1024 ** 2;
const PITCH = 9.5;
const headX = (i: number) => 8 + i * PITCH;
/** Where the key/value head shared by query head `i`'s group of four sits. */
const sharedX = (i: number) => headX(Math.floor(i / 4) * 4 + 1.5);
const KV_Y = 52;

// double-prompt: two attention grids on one floor.
const CELL = 4;
const FLOOR = 142;
const DOUBLED = [
  { tokens: 12, x: 12 },
  { tokens: 24, x: 76 },
];

export function AttentionAtScaleAnimation() {
  const ref = useSceneTimeline<SVGSVGElement>((tl, segments) => {
    const { at, dur } = narrationCues(segments);
    /** First appearance of an element (also hides it from the start). */
    const show = (
      target: string | string[],
      seg: string,
      pos: number,
      seconds = 0.35,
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
    const draw = (target: string, seg: string, pos: number, seconds = 0.5) =>
      tl
        .set(target, { opacity: 0 }, 0)
        .set(target, { opacity: 1 }, pos)
        .fromTo(
          target,
          { strokeDashoffset: 100 },
          { strokeDashoffset: 0, duration: dur(seg, seconds), ease: 'power1.inOut' },
          pos,
        );

    // many-heads — scene 2's grid shrinks into one of 32; their outputs are joined and mixed.
    let s = 'many-heads';
    tl.set('.grid', { x: GRID.x, y: GRID.y, scale: 1, svgOrigin: '0 0' }, 0);
    show('.one-head', s, at(s), 0.3);
    show('.one-question', s, at(s, 'one question'), 0.3);
    show('.it-row', s, at(s, 'one question'), 0.3);
    const fan = at(s, 'Qwen 3', -0.2);
    fade(['.grid-row-label', '.grid-col-label', '.it-row', '.one'], 0, s, fan, 0.2);
    tl.to(
      '.grid',
      {
        x: real.x,
        y: real.y,
        scale: TILE / GRID.size,
        duration: dur(s, 0.6),
        ease: 'power2.inOut',
      },
      fan + dur(s, 0.15),
    );
    const landed = fan + dur(s, 0.75);
    tl.set('.tile-real', { opacity: 0 }, 0)
      .set('.tile-real', { opacity: 1 }, landed)
      .set('.grid', { opacity: 0 }, landed);
    // The others spread out from the first one, each in its own place, so none overlap.
    tl.fromTo(
      '.tile-other',
      { opacity: 0 },
      {
        opacity: 1,
        duration: dur(s, 0.25),
        stagger: (i: number) => {
          const tile = i < REAL ? i : i + 1;
          return dur(s, 0.1) * Math.hypot((tile % 8) - REAL, Math.floor(tile / 8));
        },
      },
      landed - dur(s, 0.1),
    );
    show('.many', s, at(s, 'thirty-two'), 0.3);
    show('.own', s, at(s, 'each with'), 0.3);
    show('.matrix', s, at(s, 'its own'), 0.25);
    show('.tile-matrices', s, at(s, 'its own'), 0.2, 0.025);
    const join = at(s, 'One more', -0.3);
    // Each head lights up as its piece of the output arrives below.
    tl.fromTo(
      '.tile-fill',
      { attr: { 'fill-opacity': 0.4 } },
      {
        attr: { 'fill-opacity': 0.9 },
        duration: dur(s, 0.15),
        stagger: dur(s, 0.02),
        yoyo: true,
        repeat: 1,
      },
      join,
    );
    tl.fromTo(
      '.out-cell',
      { opacity: 0, y: -5 },
      { opacity: 1, y: 0, duration: dur(s, 0.2), stagger: dur(s, 0.02), ease: 'power2.out' },
      join + dur(s, 0.1),
    );
    show('.concat-label', s, join + dur(s, 0.5), 0.25);
    show('.mix', s, at(s, 'matrix mixes', 0.1), 0.3);
    tl.fromTo(
      '.mixed',
      { opacity: 0, y: -14 },
      { opacity: 1, y: 0, duration: dur(s, 0.4), ease: 'power2.out' },
      at(s, 'their outputs', -0.1),
    );
    show('.mixed-label', s, at(s, 'their outputs', 0.1), 0.25);

    // real-head — tile 1 comes back with its measured weights.
    s = 'real-head';
    tl.set('.grid', { opacity: 1 }, at(s)).set('.tile-real', { opacity: 0 }, at(s));
    fade(['.tile-other', '.many', '.own', '.join'], 0, s, at(s), 0.3);
    tl.to(
      '.grid',
      { x: GRID.x, y: GRID.y, scale: 1, duration: dur(s, 0.7), ease: 'power2.inOut' },
      at(s, undefined, 0.15),
    );
    fade(['.grid-row-label', '.grid-col-label'], 1, s, at(s, undefined, 0.85), 0.3);
    show(['.head-name', '.head-count'], s, at(s, 'from layer', -0.2), 0.3);
    show('.real-badge', s, at(s, 'reading our'), 0.3);
    tl.fromTo(
      '.grid-cell',
      { attr: { 'fill-opacity': 0.4 } },
      {
        attr: {
          'fill-opacity': (i: number) => 0.06 + 0.94 * (HEAD[Math.floor(i / 12)]?.[i % 12] ?? 0),
        },
        duration: dur(s, 0.4),
        stagger: (i: number) => Math.floor(i / 12) * dur(s, 0.1),
      },
      at(s, 'from layer'),
    );
    fade('.it-row', 1, s, at(s, '"It" puts'), 0.3);
    show('.bug-cell', s, at(s, 'seventy-four'), 0.25);
    draw('.bug-lead', s, at(s, 'seventy-four'), 0.3);
    show('.bug-share', s, at(s, 'seventy-four', 0.2), 0.3);
    tl.fromTo(
      '.matrix-fill',
      { attr: { 'fill-opacity': 0.12 } },
      { attr: { 'fill-opacity': 0.5 }, duration: dur(s, 0.4), stagger: dur(s, 0.15) },
      at(s, 'Training'),
    );
    show('.not-coded', s, at(s, 'Nobody'), 0.3);
    fade('.not-coded', 0, s, at(s, 'Training', -0.2), 0.2);
    show('.learned', s, at(s, 'Training', 0.05), 0.3);

    // first-token — the first column, read out as one bar per row.
    s = 'first-token';
    fade(
      ['.bug-cell', '.bug-lead', '.bug-share', '.it-row', '.matrices', '.learned', '.real-badge'],
      0,
      s,
      at(s),
    );
    fade('.head-count', 0, s, at(s), 0.2);
    tl.fromTo(
      '.head-name',
      { y: 0 },
      { y: -25, duration: dur(s, 0.4), ease: 'power2.inOut' },
      at(s, undefined, 0.2),
    );
    show('.the-column', s, at(s, undefined, 0.3), 0.3);
    show('.the-title', s, at(s, undefined, 0.6), 0.3);
    tl.fromTo(
      '.the-bar',
      { attr: { width: 0 } },
      {
        attr: { width: (i: number) => BAR_W * (HEAD[i]?.[0] ?? 0) },
        duration: dur(s, 0.5),
        stagger: dur(s, 0.14),
        ease: 'power2.out',
      },
      at(s, 'rows pile'),
    );
    show('.the-share', s, at(s, 'rows pile', 0.3), 0.2, 0.14);
    fade('.the-title', 0, s, at(s, 'attention sink', -0.3), 0.2);
    show('.nothing', s, at(s, 'attention sink'), 0.3);
    fade(['.the-row-7', '.the-row-8'], 0.35, s, at(s, 'attention sink'), 0.4);

    // no-position — "bug" and "it" leave the grid; moving "bug" doesn't change the dot product.
    s = 'no-position';
    fade(['.grid', '.first'], 0, s, at(s), 0.3);
    // The other labels go first; then the two chips replace theirs in the same spot.
    fade('.grid-col-label', 0, s, at(s), 0.12);
    tl.to(
      '.grid-row-label',
      { opacity: (i: number) => (i === BUG || i === IT ? 1 : 0), duration: dur(s, 0.12) },
      at(s),
    );
    const leave = at(s, undefined, 0.14);
    tl.set('.grid-row-label', { opacity: 0 }, leave);
    tl.set('.chip-pair', { opacity: 0 }, 0).set('.chip-pair', { opacity: 1 }, leave);
    [BUG, IT].forEach((i) =>
      tl.fromTo(
        `.chip-${i}`,
        { x: GRID.x - 1 - chipW(i), y: GRID.y + i * GRID.cell - 2 },
        { x: chipX(i), y: CHIPS_Y, duration: dur(s, 0.6), ease: 'power2.inOut' },
        leave,
      ),
    );
    PROMPT.forEach((_, i) => {
      if (i !== BUG && i !== IT) tl.set(`.chip-${i}`, { x: chipX(i), y: CHIPS_Y }, 0);
    });
    show('.chip-other', s, at(s, undefined, 0.75), 0.2);
    show(['.dial', '.legend', '.score', '.toy-badge'], s, at(s, undefined, 0.52), 0.25);
    /** "bug" ducks below the row and "is not" closes the gap, or the reverse. */
    const swap = (pos: number, there: boolean) => {
      const [down, across] = [dur(s, 0.3), dur(s, 0.6)];
      const ease = 'power1.inOut';
      tl.to(`.chip-${BUG}`, { y: CHIPS_Y + 18, duration: down, ease }, pos)
        .to(`.chip-${BUG}`, { x: chipX(there ? NOT : BUG), duration: across, ease }, pos + down)
        .to(`.chip-${BUG}`, { y: CHIPS_Y, duration: down, ease }, pos + down + across);
      const shift = there ? chipX(BUG) - chipX(BUG + 1) : 0;
      [BUG + 1, NOT].forEach((i) =>
        tl.to(`.chip-${i}`, { x: chipX(i) + shift, duration: across, ease }, pos + down),
      );
    };
    swap(at(s, 'has no idea', -0.1), true);
    show('.any-place', s, at(s, 'no idea'), 0.3);

    // rotate-vectors — both arrows turn 10° per position; "it" keeps going until position 8.
    s = 'rotate-vectors';
    // "bug" goes home only now: the segment before is too short for both moves.
    swap(at(s), false);
    fade('.any-place', 0, s, at(s), 0.2);
    tl.set(['.arm-key', '.arm-query', '.spin', '.upright'], { rotation: 0, svgOrigin: '0 0' }, 0);
    show('.angles', s, at(s, 'each query'), 0.3);
    const turn = at(s, 'by an angle');
    const step = (at(s, 'position. ') - turn) / IT;
    show('.index-0', s, at(s, 'each query'), 0.2);
    tl.to('.arm-key', { rotation: -STEP * BUG, duration: step * BUG, ease: 'none' }, turn);
    tl.to('.arm-query', { rotation: -STEP * IT, duration: step * IT, ease: 'none' }, turn);
    PROMPT.forEach((_, i) => {
      if (i === 0) return;
      const t = turn + step * i;
      show(`.index-${i}`, s, t - step * 0.3, 0.15);
      if (i > IT) return;
      tl.set('.query-position', { textContent: `${i}` }, t);
      tl.set('.query-angle', { textContent: `${i * STEP}` }, t);
      tl.set('.score', { textContent: scoreAt((i - BUG) * STEP) }, t);
      if (i === BUG) {
        tl.set('.key-position', { textContent: `${i}` }, t);
        tl.set('.key-angle', { textContent: `${i * STEP}` }, t);
      }
    });
    show('.wedge', s, turn + step * IT, 0.3);
    show('.rope', s, at(s, 'This is rotary'), 0.3);

    // shift-both — +100 positions: 1,000° for both, so the wedge turns but keeps its shape.
    s = 'shift-both';
    fade(['.chip-other', '.index-other'], 0, s, at(s), 0.25);
    fade('.rope', 0, s, at(s), 0.2);
    draw('.apart-line', s, at(s, undefined, 0.3), 0.4);
    show('.apart-label', s, at(s, undefined, 0.4), 0.3);
    const move = at(s, 'both tokens');
    const spin = { duration: at(s, 'between them') - move, ease: 'power1.inOut' };
    tl.to('.spin', { rotation: -100 * STEP, ...spin }, move);
    tl.to('.upright', { rotation: 100 * STEP, ...spin }, move);
    const count = (target: string, from: number, to: number, snap = 1) =>
      tl.fromTo(
        target,
        { textContent: `${from}` },
        { textContent: `${to}`, snap: { textContent: snap }, ...spin, immediateRender: false },
        move,
      );
    [
      { name: 'key', i: BUG },
      { name: 'query', i: IT },
    ].forEach(({ name, i }) => {
      count(`.index-${i}`, i, i + 100);
      count(`.${name}-position`, i, i + 100);
      count(`.${name}-angle`, i * STEP, (i + 100) * STEP, STEP);
    });
    show('.rotation-rates', s, at(s, 'both tokens'), 0.3);

    // recompute — the two chips now label their columns in a long row of keys and values.
    s = 'recompute';
    fade(['.rotation', '.toy-badge', '.apart', '.index'], 0, s, at(s), 0.25);
    [BUG, IT].forEach((i) =>
      tl.to(
        `.chip-${i}`,
        { x: colMid(i) - chipW(i) / 2, y: 42, duration: dur(s, 0.6), ease: 'power2.inOut' },
        at(s, undefined, 0.2),
      ),
    );
    show('.log', s, at(s, undefined, 0.5), 0.3);
    show('.old-column', s, at(s, undefined, 0.5), 0.2, 0.012);
    show('.call-999', s, at(s, undefined, 0.5), 0.25);
    const wipe = at(s, 'token one', -0.1);
    fade('.call-999', 0, s, wipe, 0.15);
    show('.call-1000', s, wipe + dur(s, 0.18), 0.2);
    show('.new-slot', s, wipe, 0.3);
    fade('.old-column', 0, s, wipe, 0.25);
    const sweep = at(s, 'would recompute');
    const sweepTime = at(s, 'every token', 0.4) - sweep;
    tl.fromTo(
      '.compute',
      { opacity: 0, x: 0 },
      { opacity: 1, duration: dur(s, 0.15), immediateRender: true },
      sweep - dur(s, 0.15),
    );
    tl.to(
      '.compute',
      { x: (COLS.at(-1) ?? 0) - (COLS[0] ?? 0), duration: sweepTime, ease: 'none' },
      sweep,
    );
    const first = COLS[0] ?? 0;
    const span = (COLS.at(-1) ?? 0) - first;
    COLS.forEach((x, i) =>
      tl.to(
        `.old-column-${i}`,
        { opacity: 1, duration: dur(s, 0.08) },
        sweep + (sweepTime * (x - first)) / span,
      ),
    );
    show('.redo', s, sweep, 0.3);

    // kv-cache — nothing to the right can change a column, so it is kept; only the new one is work.
    s = 'kv-cache';
    fade(['.redo', '.call-1000', '.compute'], 0, s, at(s), 0.25);
    draw('.look-left', s, at(s, "can't change"), 0.5);
    show('.look-left-head', s, at(s, "can't change", 0.45), 0.15);
    show('.look-ok', s, at(s, "can't change", 0.2), 0.3);
    draw('.look-right', s, at(s, 'tokens never', 0.1), 0.35);
    show('.look-cross', s, at(s, 'look right', -0.1), 0.2);
    const keep = at(s, 'So keep');
    fade('.look', 0, s, keep - dur(s, 0.1), 0.2);
    draw('.cache-frame', s, keep, 0.6);
    show('.reuse', s, keep + dur(s, 0.2), 0.3);
    tl.set('.compute', { x: NEW_X - first }, keep + dur(s, 0.2));
    fade('.compute', 1, s, keep + dur(s, 0.25), 0.2);
    show('.new-column', s, keep + dur(s, 0.5), 0.25);
    fade('.compute', 0, s, keep + dur(s, 0.9), 0.25);
    show('.cache-name', s, at(s, "That's the"), 0.3);
    show('.memoization', s, at(s, 'memoization'), 0.3);
    const eat = at(s, 'that eats', -0.2);
    show('.gauge', s, at(s, 'memoization', 0.2), 0.3);
    tl.fromTo(
      '.gauge-fill',
      { attr: { width: 30 } },
      { attr: { width: 150 }, duration: dur(s, 0.9), ease: 'steps(5)' },
      eat,
    );
    for (let i = 1; i <= 5; i++) {
      const t = eat + dur(s, i * 0.18);
      tl.set('.new-number', { textContent: `1,00${i}` }, t);
      tl.set('.new-column', { opacity: 0.25 }, t).to(
        '.new-column',
        { opacity: 1, duration: dur(s, 0.13) },
        t,
      );
    }

    // cache-size — the newest column opens into its 32 heads.
    s = 'cache-size';
    fade(['.log', '.old', '.cache', '.chip-pair', '.gauge'], 0, s, at(s), 0.25);
    tl.set('.new-column', { opacity: 0 }, at(s));
    tl.set('.kv-head', { opacity: 0 }, 0).set('.kv-head', { opacity: 1 }, at(s));
    tl.fromTo(
      '.kv-head',
      { x: NEW_X, y: COL.k + 8 },
      {
        x: (i: number) => headX(i),
        y: KV_Y,
        duration: dur(s, 0.6),
        stagger: { each: dur(s, 0.02), from: 'start' },
        ease: 'power2.inOut',
      },
      at(s, undefined, 0.1),
    );
    show('.one-token', s, at(s, undefined, 0.4), 0.3);
    show('.kv-count', s, at(s, 'thirty-two', 0.2), 0.3);
    show('.formula-1', s, at(s, 'the cache grows', -0.2), 0.3);
    show('.formula-2', s, at(s, 'the cache grows', 0.4), 0.3);
    show('.per-token', s, at(s, 'half a'), 0.3);

    // shared-heads — four query heads per key/value head; every number follows from that.
    s = 'shared-heads';
    fade('.one-token', 0, s, at(s), 0.2);
    show('.query-count', s, at(s, undefined, 0.2), 0.3);
    show('.query-head', s, at(s, undefined, 0.2), 0.2, 0.015);
    show('.link', s, at(s, undefined, 0.5), 0.2, 0.01);
    const share = at(s, 'share one');
    const merge = { duration: dur(s, 0.8), ease: 'power2.inOut' };
    tl.to('.kv-head', { x: (i: number) => sharedX(i), ...merge }, share);
    tl.fromTo(
      '.link',
      { attr: { x2: (i: number) => headX(i) + 4.25 } },
      { attr: { x2: (i: number) => sharedX(i) + 4.25 }, ...merge },
      share,
    );
    fade('.kv-extra', 0, s, share + dur(s, 0.8), 0.15);
    const swapText = (from: string, to: string, pos: number) => {
      fade(from, 0, s, pos, 0.15);
      show(to, s, pos + dur(s, 0.15), 0.2);
    };
    swapText('.kv-32', '.kv-8', share + dur(s, 0.8));
    swapText('.formula-32', '.formula-8', share + dur(s, 1.1));
    tl.fromTo(
      '.kib',
      { textContent: `${kibPerToken(32)}` },
      {
        textContent: `${kibPerToken(8)}`,
        snap: { textContent: 1 },
        immediateRender: false,
        ...merge,
      },
      share + dur(s, 1.1),
    );
    const quarter = at(s, "That's a quarter");
    fade('.formula', 0, s, quarter - dur(s, 0.3), 0.2);
    // The bar is today's cache; the dashed outline grows to what it would be without sharing.
    show('.bar', s, quarter - dur(s, 0.1), 0.2);
    tl.fromTo(
      '.bar-outline',
      { attr: { width: 76 } },
      { attr: { width: 304 }, ...merge },
      quarter + dur(s, 0.15),
    );
    show('.unshared-token', s, quarter + dur(s, 0.9), 0.3);
    show('.total', s, at(s, 'and still'), 0.3);
    const grow = at(s, 'still about');
    // Tokens and GiB climb together, in steps of 1/16 of the context.
    for (let i = 1; i <= 16; i++) {
      const t = grow + (i / 16) * (at(s, 'at Qwen', 0.4) - grow);
      tl.set('.tokens', { textContent: ((FULL_CONTEXT * i) / 16).toLocaleString('en-US') }, t);
      // With its unit: GSAP would restore a bare "0.0" as "0" when seeking backwards.
      tl.set('.gib', { textContent: `${((gib(8) * i) / 16).toFixed(1)} GiB` }, t);
    }
    swapText('.unshared-token', '.unshared-total', at(s, 'full context', -0.2));

    // prefill, decode — the same row of positions, processed all at once and then one by one.
    s = 'prefill';
    fade('.head-demo', 0, s, at(s));
    show('.prefill', s, at(s), 0.1);
    show('.prompt-cell', s, at(s, undefined, 0.3), 0.25, 0.1);
    show('.prefill-text', s, at(s, 'prefill'));
    s = 'decode';
    show('.decode', s, at(s));
    show('.decode-cell', s, at(s, 'the new token'), 0.3);

    // double-prompt — twice the side, four times the area.
    s = 'double-prompt';
    fade(['.prefill', '.decode'], 0, s, at(s), 0.2);
    show('.grid-12', s, at(s, undefined, 0.2));
    show('.grid-24', s, at(s, 'double'));
    show('.cost-cache', s, at(s, 'Cache storage'));
    show('.cost-mlp', s, at(s, 'MLP work'));
    show('.cost-attention', s, at(s, 'four times', -0.1));
    show('.quarters', s, at(s, 'four times', 0.2));
  });

  const accent = 'var(--tm-accent)';
  const orange = PARTS.attention.color;
  const muted = { fontSize: 12, fill: 'var(--tm-muted)' } as const;
  const strong = { fontSize: 12, fontWeight: 600, fill: 'var(--tm-text)' } as const;
  const code = { fontSize: 12, fontFamily: MONO, fill: 'var(--tm-text)' } as const;
  const big = { ...strong, fontSize: 20, fontWeight: 700 } as const;
  const line = { ...DRAWN_LINE, stroke: 'var(--tm-text)', strokeWidth: 1.75 } as const;
  const ring = { fill: 'none', stroke: 'var(--tm-text)', strokeWidth: 2 } as const;

  return (
    <svg
      ref={ref}
      viewBox="0 0 320 180"
      role="img"
      aria-label={
        'Three additions to attention. First, 32 heads per layer, each with its own query matrix, their ' +
        'outputs mixed by one more matrix; in the real layer 12, head 1 (counting from 0), "it" puts ' +
        '74 percent of its attention on "bug", while most other rows look at the first token. ' +
        'Second, rotary position embedding: in a toy example with 10 degrees per position, arrows ' +
        'for positions 1 and 8 stay 70 degrees apart when both move 100 places. Other coordinate pairs rotate at different rates. Third, the KV ' +
        'cache keeps the keys and values of earlier tokens. With 32 key and value heads it grows ' +
        'by 576 KiB per token; with 8 shared ones by 144 KiB, or 5.6 GiB at 40,960 tokens. ' +
        'Prefill processes 12 rows together; decode adds one row that looks at 13 positions. ' +
        'Doubling the prompt doubles the cache and the MLP work, and roughly quadruples attention ' +
        'during prefill.'
      }
    >
      <g aria-hidden="true" className="head-demo">
        {/* many-heads */}
        {HEADS.map(({ x, y }, i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            <g className={i === REAL ? 'tile-real' : 'tile-other'}>
              <rect
                width={TILE}
                height={TILE}
                fill="var(--tm-surface)"
                stroke="var(--tm-muted)"
                strokeWidth={0.75}
              />
              <path className="tile-fill" d={STAIRS} fill={accent} fillOpacity={0.4} />
              <g className="tile-matrices" fill={orange}>
                <rect x={14} y={1.5} width={7} height={7} />
              </g>
            </g>
          </g>
        ))}
        <g className="one">
          <text className="one-head" x={PANEL_X} y={80} {...big}>
            1 head
          </text>
          <text className="one-question" x={PANEL_X} y={100} {...strong} fontSize={14}>
            1 question
          </text>
        </g>
        <g className="many">
          <text x={208} y={28} {...big}>
            32 heads
          </text>
          <text x={208} y={44} {...muted}>
            per layer
          </text>
        </g>
        <text className="own" x={208} y={67} {...muted}>
          each has its own
        </text>
        <g className="matrices">
          {['Wq'].map((name, i) => (
            <g key={name} className="matrix">
              <rect
                className="matrix-fill"
                x={208 + i * 36}
                y={74}
                width={32}
                height={18}
                rx={7}
                fill={orange}
                fillOpacity={0.12}
                stroke={orange}
                strokeWidth={1.5}
              />
              <text x={224 + i * 36} y={87} textAnchor="middle" {...code} fontWeight={600}>
                {name}
              </text>
            </g>
          ))}
        </g>
        <g className="join">
          {HEADS.map((_, i) => (
            <g key={i} transform={`translate(${CONCAT.x + i * CONCAT.cell} ${CONCAT.y})`}>
              <rect
                className="out-cell"
                width={CONCAT.cell - 0.75}
                height={CONCAT.h}
                fill={accent}
                fillOpacity={0.35 + 0.5 * ((i * 7) % 5) * 0.25}
              />
            </g>
          ))}
          <text className="concat-label" x={208} y={120} {...strong}>
            32 × 128 = 4,096
          </text>
          <g className="mixed">
            <VectorStrip
              x={CONCAT.x}
              y={153}
              width={CONCAT.w}
              height={CONCAT.h}
              seed={12}
              cells={32}
            />
          </g>
          <text className="mixed-label" x={208} y={163} {...strong}>
            4,096, mixed
          </text>
          <g className="mix">
            <rect
              x={CONCAT.x}
              y={127}
              width={CONCAT.w}
              height={20}
              rx={7}
              fill="var(--tm-surface)"
            />
            <rect
              x={CONCAT.x}
              y={127}
              width={CONCAT.w}
              height={20}
              rx={7}
              fill={orange}
              fillOpacity={0.16}
              stroke={orange}
              strokeWidth={1.5}
            />
            <text
              x={CONCAT.x + CONCAT.w / 2}
              y={141}
              textAnchor="middle"
              {...code}
              fontWeight={600}
            >
              Wo
            </text>
          </g>
        </g>

        {/* real-head, first-token */}
        <AttentionGrid className="grid" cell={GRID.cell} />
        <rect
          className="it-row"
          x={GRID.x}
          y={GRID.y + IT * GRID.cell}
          width={GRID.size}
          height={GRID.cell}
          {...ring}
        />
        <rect
          className="bug-cell"
          x={GRID.x + BUG * GRID.cell - 1}
          y={GRID.y + IT * GRID.cell - 1}
          width={GRID.cell + 2}
          height={GRID.cell + 2}
          {...ring}
          strokeWidth={3}
        />
        <path className="bug-lead" d={`M182 ${GRID.y + 8.5 * GRID.cell} H190`} {...line} />
        <g className="bug-share">
          <text x={194} y={145} {...big} fontSize={26}>
            74%
          </text>
          <text x={252} y={145} {...strong} fontSize={14}>
            on “bug”
          </text>
        </g>
        <DataBadge className="real-badge" kind="real" x={316 - BADGE_W} y={2} />
        <g className="first">
          <text className="head-name" x={PANEL_X} y={40} {...strong} fontSize={14}>
            layer 12, head 1
          </text>
          <text className="head-count" x={PANEL_X} y={56} {...muted}>
            (counting from 0)
          </text>
          <text className="the-title" x={PANEL_X} y={29} {...muted}>
            share on “The”
          </text>
          <text className="nothing" x={PANEL_X} y={29} {...strong}>
            attention sink
          </text>
          <rect
            className="the-column"
            x={GRID.x}
            y={GRID.y}
            width={GRID.cell}
            height={GRID.size}
            {...ring}
          />
          {HEAD.map((row, i) => (
            <g key={i} className={`the-row-${i}`}>
              <rect
                className="the-bar"
                x={PANEL_X}
                y={GRID.y + i * GRID.cell + 1.5}
                width={BAR_W * (row[0] ?? 0)}
                height={GRID.cell - 3}
                fill={accent}
              />
              <text
                className="the-share"
                x={PANEL_X + BAR_W * (row[0] ?? 0) + 4}
                y={GRID.y + (i + 0.5) * GRID.cell + 4}
                {...code}
              >
                {percent(row[0] ?? 0)}
              </text>
            </g>
          ))}
        </g>
        <text className="not-coded" x={208} y={110} {...strong}>
          not programmed
        </text>
        <text className="learned" x={208} y={110} {...strong}>
          found by training
        </text>

        {/* no-position, rotate-vectors, shift-both */}
        <g className="rotation">
          <g transform={`translate(${DIAL.x} ${DIAL.y})`}>
            <g className="dial">
              <circle r={DIAL.r} fill="var(--tm-surface)" stroke="var(--tm-muted)" />
              {Array.from({ length: 36 }, (_, i) => {
                const [a, b] = [polar(i * STEP, DIAL.r), polar(i * STEP, DIAL.r - 4)];
                return (
                  <line
                    key={i}
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke="var(--tm-muted)"
                    strokeWidth={0.75}
                  />
                );
              })}
              <g className="spin">
                <g className="wedge">
                  <path
                    d={`M0 0 L${wedge[0]?.x} ${wedge[0]?.y} A24 24 0 0 0 ${wedge[1]?.x} ${wedge[1]?.y} Z`}
                    fill={accent}
                    fillOpacity={0.3}
                  />
                  <g transform={`translate(${wedgeLabel.x} ${wedgeLabel.y})`}>
                    <g className="upright">
                      <text x={2} y={4.5} textAnchor="middle" {...strong} fontSize={13}>
                        70°
                      </text>
                    </g>
                  </g>
                </g>
                <g className="arm-query">
                  <path d="M0 0 H48" stroke={accent} strokeWidth={5} />
                  <path d="M46 -6.5 L57 0 L46 6.5 Z" fill={accent} />
                </g>
                <g className="arm-key">
                  <path
                    d="M0 0 H48"
                    stroke="var(--tm-text)"
                    strokeWidth={2}
                    strokeDasharray="5 3"
                  />
                  <path d="M47 -4 L57 0 L47 4 Z" fill="var(--tm-text)" />
                </g>
              </g>
              <circle r={3} fill="var(--tm-text)" />
            </g>
          </g>
          <g className="legend">
            <path d={`M${DIAL_X} 64 h20`} stroke={accent} strokeWidth={5} />
            <text x={DIAL_X + 26} y={68} {...strong}>
              query of “it”
            </text>
            <path
              d={`M${DIAL_X} 97 h20`}
              stroke="var(--tm-text)"
              strokeWidth={2}
              strokeDasharray="5 3"
            />
            <text x={DIAL_X + 26} y={101} {...strong}>
              key of “bug”
            </text>
          </g>
          <g className="angles">
            {[
              { name: 'query', y: 83 },
              { name: 'key', y: 116 },
            ].map(({ name, y }) => (
              <g key={name}>
                <text className={`${name}-position`} x={218} y={y} textAnchor="end" {...code}>
                  0
                </text>
                <text x={224} y={y} {...code}>
                  × 10° =
                </text>
                <text className={`${name}-angle`} x={308} y={y} textAnchor="end" {...code}>
                  0
                </text>
                <text x={308} y={y} {...code}>
                  °
                </text>
              </g>
            ))}
          </g>
          <text className="score" x={DIAL_X} y={140} {...code} fontSize={16} fontWeight={700}>
            {scoreAt(0)}
          </text>
          <text className="any-place" x={DIAL_X} y={158} {...strong}>
            wherever they are
          </text>
          <g className="rope">
            <text x={DIAL_X} y={158} {...strong}>
              RoPE: rotary
            </text>
            <text x={DIAL_X} y={173} {...strong}>
              position embedding
            </text>
          </g>
          <g className="rotation-rates">
            <text x={DIAL_X} y={158} {...strong}>
              Other coordinate pairs
            </text>
            <text x={DIAL_X} y={173} {...strong}>
              rotate at different rates.
            </text>
          </g>
        </g>
        <DataBadge className="toy-badge" kind="toy" x={316 - BADGE_W} y={38} />
        <g className="apart">
          <path
            className="apart-line"
            d={`M${chipX(BUG) + chipW(BUG) + 4} 24 V29 H${chipX(IT) - 7} V24`}
            {...line}
          />
          <text
            className="apart-label"
            x={(chipX(BUG) + chipW(BUG) + chipX(IT)) / 2}
            y={18}
            textAnchor="middle"
            {...strong}
          >
            7 apart
          </text>
        </g>
        <g className="index">
          {PROMPT.map((_, i) => (
            <text
              key={i}
              className={`index-${i}${i === BUG || i === IT ? '' : ' index-other'}`}
              x={chipX(i) + chipW(i) / 2}
              y={33}
              textAnchor="middle"
              {...code}
              fontWeight={i === BUG || i === IT ? 700 : 400}
              fill={i === BUG || i === IT ? 'var(--tm-text)' : 'var(--tm-muted)'}
            >
              {i}
            </text>
          ))}
        </g>

        {/* recompute, kv-cache */}
        <g className="log">
          <text x={6} y={COL.k + 14} {...strong}>
            K
          </text>
          <text x={6} y={COL.v + 14} {...strong}>
            V
          </text>
          <text x={160.5} y={COL.v + 2} textAnchor="middle" {...strong}>
            …
          </text>
          {COLS.map((x) => (
            <g key={x} fill="none" stroke="var(--tm-muted)" strokeWidth={0.75}>
              <rect x={x} y={COL.k} width={COL.w} height={COL.h} />
              <rect x={x} y={COL.v} width={COL.w} height={COL.h} />
            </g>
          ))}
          <g className="new-slot">
            <g fill="none" stroke="var(--tm-text)" strokeDasharray="3 2">
              <rect x={NEW_X} y={COL.k} width={COL.w} height={COL.h} />
              <rect x={NEW_X} y={COL.v} width={COL.w} height={COL.h} />
            </g>
            <text className="new-number" x={316} y={54} textAnchor="end" {...code} fontWeight={700}>
              1,000
            </text>
          </g>
        </g>
        <g className="old">
          {COLS.map((x, i) => (
            <g key={x} className={`old-column old-column-${i}`} fill={accent}>
              <rect x={x} y={COL.k} width={COL.w} height={COL.h} fillOpacity={0.9} />
              <rect x={x} y={COL.v} width={COL.w} height={COL.h} fillOpacity={0.5} />
            </g>
          ))}
        </g>
        <g className="new-column" fill={accent}>
          <rect x={NEW_X} y={COL.k} width={COL.w} height={COL.h} fillOpacity={0.9} />
          <rect x={NEW_X} y={COL.v} width={COL.w} height={COL.h} fillOpacity={0.5} />
        </g>
        <rect
          className="compute"
          x={(COLS[0] ?? 0) - 3}
          y={COL.k - 4}
          width={COL.w + 6}
          height={50}
          rx={5}
          fill={orange}
          fillOpacity={0.25}
          stroke={orange}
          strokeWidth={2.5}
        />
        <text className="call-999" x={6} y={18} {...strong} fontSize={14}>
          generate token 999
        </text>
        <text className="call-1000" x={6} y={18} {...strong} fontSize={14}>
          generate token 1,000
        </text>
        <text className="redo" x={6} y={132} {...strong} fontSize={14}>
          999 keys and values, all over again
        </text>
        <g className="look">
          <path
            className="look-left"
            d={`M${colMid(IT)} 40 Q${(colMid(BUG) + colMid(IT)) / 2} 14 ${colMid(BUG) + 3} 37`}
            {...line}
          />
          <path
            className="look-left-head"
            d={`M${colMid(BUG) - 1} 41 l1.5 -9 l6.5 5.5 Z`}
            fill="var(--tm-text)"
          />
          <text className="look-ok" x={6} y={132} {...strong} fontSize={14}>
            built only from tokens to the left
          </text>
          <path className="look-right" d={`M${colMid(IT) + 14} 50 H160`} {...line} />
          <g className="look-cross">
            <path d="M160 44 l12 12 m0 -12 l-12 12" stroke="var(--tm-text)" strokeWidth={3} />
            <text x={180} y={54} {...strong}>
              never right
            </text>
          </g>
        </g>
        <g className="cache">
          <rect
            className="cache-frame"
            x={18}
            y={60}
            width={287}
            height={50}
            rx={4}
            {...line}
            strokeWidth={2.5}
          />
          <text className="cache-name" x={6} y={22} {...big}>
            KV cache
          </text>
          <text className="memoization" x={112} y={22} {...strong} fontSize={14}>
            = memoization
          </text>
          <text className="reuse" x={6} y={132} {...strong} fontSize={14}>
            compute 1, reuse the rest
          </text>
        </g>
        <g className="gauge">
          <text x={6} y={GAUGE.y + 12} {...strong}>
            VRAM
          </text>
          <rect
            className="gauge-fill"
            x={GAUGE.x}
            y={GAUGE.y}
            width={150}
            height={GAUGE.h}
            fill={accent}
            fillOpacity={0.7}
          />
          <rect
            x={GAUGE.x}
            y={GAUGE.y}
            width={GAUGE.w}
            height={GAUGE.h}
            fill="none"
            stroke="var(--tm-text)"
            strokeWidth={1.25}
          />
        </g>

        {/* the prompt's chips; "bug" last, so it passes in front of its neighbours */}
        {PROMPT.map((t, i) => ({ t, i }))
          .sort((a, b) => Number(a.i === BUG) - Number(b.i === BUG))
          .map(({ t, i }) => (
            <g key={i} className={i === BUG || i === IT ? 'chip-pair' : 'chip-other'}>
              <TokenChip className={`chip-${i}`} text={t.text} />
            </g>
          ))}

        {/* cache-size, shared-heads */}
        <text className="one-token" x={8} y={40} {...strong} fontSize={14}>
          1 token, in every layer:
        </text>
        <text className="query-count" x={8} y={14} {...strong} fontSize={14}>
          32 query heads
        </text>
        {HEADS.map((_, i) => (
          <g key={i}>
            <line
              className="link"
              x1={headX(i) + 4.25}
              y1={30}
              x2={headX(i) + 4.25}
              y2={KV_Y - 1}
              stroke="var(--tm-muted)"
              strokeWidth={1}
            />
            <circle className="query-head" cx={headX(i) + 4.25} cy={26} r={4} fill={orange} />
          </g>
        ))}
        {HEADS.map((_, i) => (
          <g key={i} className={`kv-head${i % 4 ? ' kv-extra' : ''}`} fill={accent}>
            <rect width={8.5} height={24} fill="var(--tm-surface)" />
            <rect width={8.5} height={11.5} fillOpacity={0.9} />
            <rect y={12.5} width={8.5} height={11.5} fillOpacity={0.5} />
          </g>
        ))}
        <g className="kv-count">
          {[32, 8].map((n) => (
            <text key={n} className={`kv-${n}`} x={8} y={92} {...strong} fontSize={14}>
              {n} key/value heads
            </text>
          ))}
        </g>
        <g className="formula">
          <g className="formula-1">
            {[32, 8].map((n) => (
              <text key={n} className={`formula-${n}`} x={8} y={113} {...code}>
                {`36 layers × ${n} heads × 2 (K, V)`}
              </text>
            ))}
          </g>
          <text className="formula-2" x={8} y={128} {...code}>
            × 128 numbers × 2 bytes
          </text>
        </g>
        <g className="bar">
          <rect x={8} y={104} width={76} height={20} fill={accent} fillOpacity={0.7} />
          <rect
            className="bar-outline"
            x={8}
            y={104}
            width={304}
            height={20}
            fill="none"
            stroke="var(--tm-text)"
            strokeDasharray="4 3"
          />
          {[
            { name: 'unshared-token', size: `${kibPerToken(32)} KiB` },
            { name: 'unshared-total', size: `${gib(32)} GiB` },
          ].map(({ name, size }) => (
            <text key={name} className={name} x={198} y={118} textAnchor="middle" {...strong}>
              without sharing: {size}
            </text>
          ))}
        </g>
        <g className="per-token">
          <text className="kib" x={42} y={152} textAnchor="end" {...big}>
            {kibPerToken(32)}
          </text>
          <text x={48} y={152} {...big}>
            KiB per token
          </text>
        </g>
        <g className="total">
          <text x={8} y={175} {...strong} fontSize={14}>
            ×
          </text>
          <text className="tokens" x={72} y={175} textAnchor="end" {...code} fontSize={14}>
            0
          </text>
          <text x={78} y={175} {...strong} fontSize={14}>
            tokens =
          </text>
          <text className="gib" x={148} y={175} {...big}>
            0.0 GiB
          </text>
        </g>
      </g>
      <g aria-hidden="true">
        {['Prefill', 'Decode'].map((phase, i) => (
          <g key={phase} className={phase.toLowerCase()} transform={`translate(12 ${i * 72 + 40})`}>
            <text className={i ? undefined : 'prefill-text'} {...strong}>
              {phase} · {i ? 'time between tokens' : 'time to first token'}
            </text>
            <text className={i ? undefined : 'prefill-text'} x={296} textAnchor="end" {...code}>
              [{i ? 1 : 12}, 4096]
            </text>
            {Array.from({ length: 12 + i }, (_, j) => (
              <rect
                key={j}
                className={i ? (j === 12 ? 'decode-cell' : undefined) : 'prompt-cell'}
                x={j * 23}
                y={7}
                width={20}
                height={13}
                rx={3}
                fill={i && j < 12 ? 'var(--tm-muted)' : accent}
                fillOpacity={i && j < 12 ? 0.45 : 1}
              />
            ))}
            <text className={i ? undefined : 'prefill-text'} y={35} {...muted}>
              {i ? '12 cached + “ code” → 13 positions' : '12 prompt positions → first prediction'}
            </text>
          </g>
        ))}
        {DOUBLED.map(({ tokens, x }) => (
          <g key={tokens} className={`grid-${tokens}`}>
            <path
              d={stairs(tokens, CELL)}
              transform={`translate(${x} ${FLOOR - tokens * CELL})`}
              fill={accent}
              fillOpacity={0.4}
              stroke={accent}
            />
            <text x={x + (tokens * CELL) / 2} y={FLOOR + 16} textAnchor="middle" {...muted}>
              {tokens} tokens
            </text>
          </g>
        ))}
        {/* The doubled grid holds about four of the small one. */}
        <path
          className="quarters"
          d={`M76 ${FLOOR - 48} h48 v48 M76 ${FLOOR - 48} l48 48`}
          fill="none"
          stroke="var(--tm-text)"
          strokeWidth={1.5}
          strokeDasharray="4 3"
        />
        <text className="cost-cache" x={190} y={68} {...code}>
          KV cache ×2
        </text>
        <text className="cost-mlp" x={190} y={90} {...code}>
          MLP work ×2
        </text>
        <g className="cost-attention">
          <text x={190} y={118} {...code} fontWeight={700}>
            Attention ≈ ×4
          </text>
          <text x={190} y={134} {...muted}>
            during prefill
          </text>
        </g>
      </g>
    </svg>
  );
}
