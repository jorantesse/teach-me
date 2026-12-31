// Scene 2 — attention-by-hand: one query worked through with toy numbers in a table that only
// grows (query over keys → score → ÷√4 → softmax → value), then the real prompt's 12 × 12 grid.
import { useSceneTimeline } from '@teach-me/player';
import {
  AttentionGrid,
  BADGE_W,
  CHIP_H,
  DRAWN_LINE,
  DataBadge,
  MONO,
  NumberStrip,
  PARTS,
  PROMPT,
  TokenChip,
  VectorStrip,
  chipRow,
  chipWidth,
  monoWidth,
  narrationCues,
} from '../visuals';

// Toy numbers (outline.md, scene 2). Everything else in the table is computed from them.
const QUERY = [2, 0, 1, 1];
const ROWS = [
  { token: 1, name: 'bug', key: [2, 1, 1, 1], value: [10, 0, 0, 0] },
  { token: 6, name: 'code', key: [0, 2, 1, 1], value: [0, 10, 0, 0] },
  { token: 8, name: 'it', key: [1, 0, 0, 0], value: [0, 0, 10, 0] },
].map((row) => {
  const products = row.key.map((k, i) => k * (QUERY[i] ?? 0));
  const score = products.reduce((a, b) => a + b, 0);
  const scaled = score / Math.sqrt(QUERY.length);
  return { ...row, products, score, scaled, exp: Math.exp(scaled) };
});
const TOTAL = ROWS.reduce((sum, r) => sum + r.exp, 0);
const WEIGHTS = ROWS.map((r) => r.exp / TOTAL);
const BLEND = QUERY.map((_, i) =>
  Number(ROWS.reduce((sum, r, n) => sum + (r.value[i] ?? 0) * (WEIGHTS[n] ?? 0), 0).toFixed(1)),
);
const IT = 8;
const TOY_TOKENS = ROWS.map((r) => r.token);

// The table: one column per step, one row per token, a line for the working below.
const CELL = 16;
const H = 20;
const X = { chip: 4, key: 43, score: 122, scaled: 152, weight: 167, times: 210, value: 216 };
const WEIGHT_W = 38;
const VALUE_CELL = 25;
const QUERY_Y = 20;
const HEAD_Y = 54;
const rowY = (r: number) => 60 + r * 24;
const WORK_Y = 140;
const WORK_TEXT_Y = WORK_Y + 14;
const NOTE_Y = 173;

// query-key-value: the token vectors sit between their future keys and values.
const EMB = { x: 131, w: 61 };
const MATRICES = [
  { id: 'query', label: 'Wq', x: EMB.x, y: 40, w: EMB.w, h: 16 },
  { id: 'key', label: 'Wk', x: 110, y: 58, w: 18, h: 72 },
  { id: 'value', label: 'Wv', x: 195, y: 58, w: 18, h: 72 },
];

// ask-it
const PROMPT_Y = 88;
const promptX = chipRow(
  PROMPT.map((t) => t.text),
  8,
);
const chipMid = (i: number) => (promptX[i] ?? 0) + chipWidth(PROMPT[i]?.text ?? '') / 2;

// softmax: all weights in one bar of length 1.
const SUM_W = 160;
const sumBars = ROWS.map((r, i) => ({
  name: r.name,
  x: X.key + SUM_W * WEIGHTS.slice(0, i).reduce((a, b) => a + b, 0),
  w: SUM_W * (WEIGHTS[i] ?? 0),
}));

// full-grid, causal-mask
const GRID = { x: 37, y: 34, cell: 12 };
const PANEL_X = 192;

// one-liner: the parts of the code in the order they run.
const CODE = { x: 10, y: 141, font: 13.5 };
const LINE = 'softmax(Q @ K.T / sqrt(d) + mask) @ V';
const STEPS = [
  { part: 'Q @ K.T', name: '1 scores' },
  { part: '/ sqrt(d)', name: '2 scale' },
  { part: '+ mask', name: '3 mask' },
  { part: 'softmax', name: '4 weights' },
  { part: '@ V', name: '5 blend' },
].map((step) => {
  const x = CODE.x + monoWidth(LINE.slice(0, LINE.indexOf(step.part)), CODE.font);
  return { ...step, x, w: monoWidth(step.part, CODE.font) };
});
const SMALL = { x: 22, y: 26, scale: 0.5, size: 72 };
const V_X = 122;
const OUT_X = 224;

export function AttentionByHandAnimation() {
  const ref = useSceneTimeline<SVGSVGElement>((tl, segments, { reducedMotion }) => {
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
      seconds = 0.3,
    ) => tl.to(target, { opacity, duration: dur(seg, seconds) }, pos);
    const draw = (target: string, seg: string, pos: number, seconds = 0.5, stagger = 0) =>
      tl.fromTo(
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
    /** Fade in while moving the last few units into place. */
    const arrive = (
      target: string,
      seg: string,
      pos: number,
      from: { x?: number; y?: number },
      seconds = 0.45,
      stagger = 0,
    ) =>
      tl.fromTo(
        target,
        { opacity: 0, x: 0, y: 0, ...from },
        {
          opacity: 1,
          x: 0,
          y: 0,
          duration: dur(seg, seconds),
          stagger: dur(seg, stagger),
          ease: 'power2.out',
        },
        pos,
      );

    // ask-it — the real prompt; " it" reaches back to everything before it.
    let s = 'ask-it';
    PROMPT.forEach((_, i) => tl.set(`.chip-${i}`, { x: promptX[i] ?? 0, y: PROMPT_Y }, 0));
    show('.prompt-chip', s, at(s), 0.3);
    show('.it-ring', s, at(s, '"it"'), 0.3);
    tl.set('.it-ring', { x: promptX[IT] ?? 0, y: PROMPT_Y }, 0);
    arrive('.it-vector', s, at(s, 'Its own'), { y: -8 });
    show('.it-question', s, at(s, "can't say"));
    fade('.it-question', 0, s, at(s, 'Attention', -0.1));
    // An undrawn line can still leave a dot at its end, so the arcs stay hidden until then.
    tl.set('.look-lines', { opacity: 0 }, 0).set(
      '.look-lines',
      { opacity: 1 },
      at(s, 'Attention', 0.3),
    );
    draw('.look-back', s, at(s, 'Attention', 0.3), 0.8, 0.12);
    tl.fromTo(
      '.look-pulse',
      { strokeDashoffset: 14 },
      { strokeDashoffset: -100, duration: dur(s, 1.1), stagger: dur(s, 0.08), ease: 'none' },
      at(s, 'pull in'),
    );

    // query-key-value — three tokens stay; their vectors go through three matrices.
    s = 'query-key-value';
    fade(['.chip-other', '.look', '.it-vector'], 0, s, at(s), 0.25);
    TOY_TOKENS.forEach((token, r) =>
      tl.to(
        `.chip-${token}`,
        { x: X.chip, y: rowY(r) + 2, duration: dur(s, 0.6), ease: 'power2.inOut' },
        at(s, undefined, 0.2 + r * 0.1),
      ),
    );
    tl.to(
      '.it-ring',
      { x: X.chip, y: rowY(2) + 2, duration: dur(s, 0.6), ease: 'power2.inOut' },
      at(s, undefined, 0.4),
    );
    tl.fromTo(
      '.embedding',
      { opacity: 0, x: X.key - EMB.x },
      { opacity: 1, x: 0, duration: dur(s, 0.6), stagger: dur(s, 0.08), ease: 'power2.out' },
      at(s, undefined, 1),
    );
    show('.matrix', s, at(s, "each token's", 0.2), 0.3, 0.15);
    show('.learned', s, at(s, "each token's", 0.2));
    const apply = (id: string, phrase: string, from: { x: number }) => {
      const t = at(s, phrase);
      tl.fromTo(
        `.matrix-fill-${id}`,
        { attr: { 'fill-opacity': 0.12 } },
        { attr: { 'fill-opacity': 0.6 }, duration: dur(s, 0.3) },
        t,
      ).to(
        `.matrix-fill-${id}`,
        { attr: { 'fill-opacity': 0.12 }, duration: dur(s, 0.4) },
        t + dur(s, 0.8),
      );
      arrive(`.strip-${id}`, s, t + dur(s, 0.2), from, 0.5, 0.1);
      show(`.name-${id}`, s, t + dur(s, 0.3), 0.3);
    };
    apply('query', 'A query', { x: 24 });
    show('.toy-badge', s, at(s, 'A query', 0.2));
    show('.means-query', s, at(s, "what I'm looking"));
    apply('key', 'A key', { x: 4 });
    fade('.learned', 0, s, at(s, 'A key'));
    show('.means-key', s, at(s, 'what I can be'));
    apply('value', 'And a value', { x: -4 });
    show('.means-value', s, at(s, 'what I hand'));

    // fuzzy-map — a hash map returns one value; attention returns some of each.
    s = 'fuzzy-map';
    fade(['.embedding', '.matrix', '.means'], 0, s, at(s), 0.25);
    draw('.match-hit', s, at(s, 'a hash map', -0.1), 0.45);
    show('.note-hash', s, at(s, 'a hash map'));
    fade('.note-hash', 0, s, at(s, 'every key', -0.35));
    draw('.match-rest', s, at(s, 'every key'), 0.7, 0.5);
    show('.note-fuzzy', s, at(s, 'every key'));
    show('.blend-slot', s, at(s, 'you get'));
    draw('.blend-in', s, at(s, 'you get'), 0.5, 0.12);

    // dot-product, other-scores — pairs light up, products line up below, the sum moves up
    // into the row it belongs to.
    s = 'dot-product';
    fade(['.match', '.note-fuzzy', '.blend-slot', '.blend-in'], 0, s, at(s), 0.25);
    const score = (r: number, seg: string, start: number, pair: number, sum: number) => {
      tl.set('.pair-key', { y: rowY(r) - rowY(0) }, start);
      QUERY.forEach((_, i) => {
        const t = start + i * pair;
        tl.set('.pair', { x: i * CELL }, t);
        show(`.product-${r}-${i}`, seg, t + pair * 0.25, 0.15);
      });
      show(`.plus-${r}`, seg, sum, 0.2);
      show(`.sum-${r}`, seg, sum + dur(seg, 0.1), 0.2);
      tl.set(`.score-${r}`, { opacity: 0, y: WORK_TEXT_Y - rowY(r) - 14 }, 0)
        .set(`.score-${r}`, { opacity: 1 }, sum + dur(seg, 0.35))
        .set(`.sum-num-${r}`, { opacity: 0 }, sum + dur(seg, 0.35))
        .to(
          `.score-${r}`,
          { y: 0, duration: dur(seg, 0.4), ease: 'power2.inOut' },
          sum + dur(seg, 0.35),
        )
        // The moving number leaves a copy behind, once it is out of the way.
        .to(`.sum-num-${r}`, { opacity: 1, duration: dur(seg, 0.1) }, sum + dur(seg, 0.62));
    };
    show('.dot-label', s, at(s, 'compare'));
    show('.pair', s, at(s, 'multiply', -0.25), 0.2);
    show('.head-score', s, at(s, 'add up'));
    const pairs = at(s, 'multiply');
    score(0, s, pairs, (at(s, 'add up') - pairs) / 4, at(s, 'add up', 0.3));
    tl.fromTo(
      '.best',
      { opacity: 0 },
      { opacity: 1, duration: dur(s, 0.3) },
      at(s, 'gives six', 0.2),
    );

    s = 'other-scores';
    fade(['.best', '.work-0'], 0, s, at(s), 0.15);
    score(1, s, at(s, undefined, 0.2), dur(s, 0.18), at(s, undefined, 0.95));
    fade('.work-1', 0, s, at(s, 'Against itself'), 0.15);
    score(2, s, at(s, 'Against itself', 0.2), dur(s, 0.18), at(s, 'Against itself', 0.95));
    fade('.pair', 0, s, at(s, 'Bigger'), 0.2);
    fade('.best', 1, s, at(s, 'Bigger', 0.1));

    // scale-scores — √ of the width, which is the number of cells in the query.
    s = 'scale-scores';
    fade(['.work-2', '.dot-label', '.best'], 0, s, at(s), 0.25);
    show('.root', s, at(s, 'the square root'));
    draw('.width-bracket', s, at(s, 'vector width', -0.2), 0.4);
    show('.width-label', s, at(s, 'vector width'));
    show(['.root-four', '.head-scaled'], s, at(s, 'vector width', 0.4));
    show('.root-real', s, at(s, 'as vectors'));
    show('.root-two', s, at(s, "Here, that's"));
    arrive('.scaled', s, at(s, "that's two", 0.1), { x: -10 }, 0.35, 0.12);

    // softmax — exponentials turn into shares of their total.
    s = 'softmax';
    fade(['.root-line', '.width'], 0, s, at(s), 0.25);
    show('.head-exp', s, at(s, 'exponentiate', -0.3), 0.25);
    arrive('.exp', s, at(s, 'exponentiate', -0.2), { x: -10 }, 0.3, 0.12);
    show(['.total', '.softmax-note'], s, at(s, 'and divide'), 0.3);
    const divide = at(s, "Now they're");
    fade(['.exp', '.head-exp'], 0, s, divide, 0.2);
    show('.head-weight', s, divide + dur(s, 0.2), 0.3);
    show('.weight', s, divide + dur(s, 0.2), 0.3, 0.1);
    tl.fromTo(
      '.weight-bar',
      { attr: { width: 0 } },
      {
        attr: { width: (i: number) => WEIGHT_W * (WEIGHTS[i] ?? 0) },
        duration: dur(s, 0.5),
        stagger: dur(s, 0.1),
        ease: 'power2.out',
      },
      divide + dur(s, 0.3),
    );
    fade('.total', 0, s, at(s, 'weights that'), 0.25);
    show('.sum-frame', s, at(s, 'that sum'), 0.2);
    sumBars.forEach((bar, i) =>
      tl.fromTo(
        `.sum-bar-${i}`,
        { attr: { width: 0 } },
        { attr: { width: bar.w }, duration: dur(s, 0.35), ease: 'none' },
        at(s, 'that sum', 0.1 + i * 0.35),
      ),
    );
    show('.sum-one', s, at(s, 'that sum', 1.15), 0.25);
    show('.sum-bug', s, at(s, '"bug" holds'), 0.3);

    // blend-values — weight × value, added up column by column, then back into " it".
    s = 'blend-values';
    fade(['.sum-line', '.softmax-note'], 0, s, at(s), 0.25);
    show('.times', s, at(s), 0.25, 0.1);
    fade('.value-1', 0.6, s, at(s, 'with those'), 0.4);
    fade('.value-2', 0.6, s, at(s, 'with those'), 0.4);
    show('.blend-out', s, at(s, 'the values'), 0.3);
    show('.blend-out .strip-number', s, at(s, 'with those'), 0.25, 0.2);
    show('.blend-mostly', s, at(s, 'Mostly'), 0.25);
    draw('.back', s, at(s, 'That goes'), 0.8);
    show('.back-head', s, at(s, 'That goes', 0.75), 0.15);
    show('.back-label', s, at(s, 'back into'), 0.3);
    show('.it-fill', s, at(s, 'That goes', 0.8), 0.3);

    // full-grid — clean cut to the real prompt; all rows fill at the same time.
    s = 'full-grid';
    fade(['.toy', '.toy-badge'], 0, s, at(s), 0.3);
    tl.set('.grid', { x: GRID.x, y: GRID.y, scale: 1, svgOrigin: '0 0' }, 0);
    show('.real-badge', s, at(s, undefined, 0.3), 0.3);
    show('.grid-row-label', s, at(s, undefined, 0.35), 0.2, 0.04);
    show('.grid-col-label', s, at(s, undefined, 0.6), 0.2, 0.04);
    show('.panel-rows', s, at(s, undefined, 0.5), 0.3);
    show('.panel-cols', s, at(s, undefined, 0.9), 0.3);
    tl.fromTo(
      '.grid-cell',
      { opacity: 0 },
      {
        opacity: 1,
        duration: dur(s, 0.25),
        stagger: (i: number) => (i % PROMPT.length) * dur(s, 0.12),
      },
      at(s, 'every token'),
    );
    show('.panel-size', s, at(s, 'a twelve by'), 0.3);
    show('.own-row', s, at(s, 'twelve grid', 0.1), 0.3);

    // causal-mask — the future is covered row by row: scores first, then weights.
    s = 'causal-mask';
    fade(['.panel-size', '.panel-own'], 0, s, at(s), 0.25);
    show('.panel-future', s, at(s, 'is the future'), 0.3);
    show('.grid-mask', s, at(s, 'is the future'), 0.25, 0.11);
    show('.masked-score', s, at(s, 'scores of'), 0.3);
    fade('.minus-inf', 0, s, at(s, 'weights of', -0.1), 0.2);
    show('.zero', s, at(s, 'weights of', 0.15), 0.25);
    show('.masked-weight', s, at(s, 'weights of'), 0.3);

    // one-liner — the grid becomes the left factor; the code lights up in running order.
    s = 'one-liner';
    // The sentence is short, so the grid already leaves during "No spoilers". Not with reduced
    // motion, where the last frame of causal-mask has to show the mask.
    const leave = reducedMotion ? at(s) : at('causal-mask', 'No spoilers');
    fade(
      ['.grid-row-label', '.grid-col-label', '.own-row-ring', '.zero', '.panel', '.real-badge'],
      0,
      s,
      leave,
      0.4,
    );
    tl.to(
      '.grid',
      {
        x: SMALL.x,
        y: SMALL.y,
        scale: SMALL.scale,
        duration: dur(s, 1),
        ease: 'power2.inOut',
      },
      leave + dur(s, 0.15),
    );
    show('.code', s, leave + dur(s, 1), 0.3);
    const run = at(s, undefined, 0.3);
    STEPS.forEach((_, i) => {
      draw(`.step-line-${i}`, s, run + dur(s, i * 0.6), 0.45);
      show(`.step-name-${i}`, s, run + dur(s, i * 0.6), 0.35);
    });
    show('.shape-weights', s, run + dur(s, 1.8), 0.35);
    show('.v-part', s, run + dur(s, 2.4), 0.35);
    show('.out-part', s, run + dur(s, 2.95), 0.3);
    show('.out-strip', s, run + dur(s, 2.95), 0.2, 0.05);
  });

  const line = { ...DRAWN_LINE, stroke: 'var(--tm-muted)', strokeWidth: 1.25 } as const;
  const muted = { fontSize: 12, fill: 'var(--tm-muted)' } as const;
  const strong = { fontSize: 12, fontWeight: 600, fill: 'var(--tm-text)' } as const;
  const code = { fontSize: 12, fontFamily: MONO, fill: 'var(--tm-text)' } as const;
  const number = { ...code, fontSize: 14, fontWeight: 700, textAnchor: 'middle' } as const;
  const ring = { fill: 'none', stroke: 'var(--tm-text)', strokeWidth: 2 } as const;
  const accent = 'var(--tm-accent)';
  const itW = chipWidth('it');

  return (
    <svg
      ref={ref}
      viewBox="0 0 320 180"
      role="img"
      aria-label={
        'Attention worked out by hand with toy numbers. The query of "it" is multiplied with the ' +
        'keys of "bug", "code" and "it", giving scores 6, 2 and 2. Divided by the square root of ' +
        'the vector width 4 they are 3, 1 and 1, and softmax turns them into weights 0.79, 0.11 ' +
        'and 0.11. The weighted sum of the values, 7.9, 1.1, 1.1, 0, is mostly "bug" and goes ' +
        'back into "it". For the real prompt this is a 12 by 12 grid of scores whose upper right ' +
        'half, the future, is masked. In code: softmax(Q @ K.T / sqrt(d) + mask) @ V.'
      }
    >
      <g aria-hidden="true">
        <g className="toy">
          {/* ask-it */}
          <g className="look">
            <g className="look-lines">
              {PROMPT.slice(0, IT).map((_, i) => {
                const [from, to] = [chipMid(i), chipMid(IT)];
                const top = PROMPT_Y - 14 - (to - from) * 0.6;
                const d = `M${from} ${PROMPT_Y - 2} Q${(from + to) / 2} ${top} ${to} ${PROMPT_Y - 3}`;
                return (
                  <g key={i}>
                    <path className="look-back" d={d} {...line} />
                    <path
                      className="look-pulse"
                      d={d}
                      pathLength={100}
                      strokeDasharray="14 200"
                      fill="none"
                      stroke={accent}
                      strokeWidth={3}
                    />
                  </g>
                );
              })}
            </g>
            <text
              className="it-question"
              x={chipMid(IT)}
              y={PROMPT_Y - 8}
              {...number}
              fontSize={28}
            >
              ?
            </text>
          </g>
          <g className="it-vector">
            <VectorStrip
              x={chipMid(IT) - EMB.w / 2}
              y={PROMPT_Y + 24}
              width={EMB.w}
              height={H}
              seed={PROMPT[IT]?.id ?? 0}
            />
            <text x={chipMid(IT)} y={PROMPT_Y + 58} textAnchor="middle" {...muted}>
              its own vector
            </text>
          </g>

          {/* tokens */}
          {PROMPT.map((t, i) => (
            <TokenChip
              key={i}
              className={`prompt-chip chip-${i}${TOY_TOKENS.includes(i) ? '' : ' chip-other'}`}
              text={t.text}
            />
          ))}
          <g className="it-ring">
            <rect
              className="it-fill"
              width={itW}
              height={CHIP_H}
              rx={3}
              fill={accent}
              fillOpacity={0.35}
            />
            <rect
              width={itW}
              height={CHIP_H}
              rx={3}
              fill="none"
              stroke={accent}
              strokeWidth={2.25}
            />
          </g>

          {/* query-key-value */}
          {ROWS.map((r, i) => (
            <g key={r.name} className="embedding">
              <VectorStrip
                x={EMB.x}
                y={rowY(i)}
                width={EMB.w}
                height={H}
                seed={PROMPT[r.token]?.id ?? 0}
              />
            </g>
          ))}
          {MATRICES.map((m) => (
            <g key={m.id} className="matrix">
              <rect
                className={`matrix-fill-${m.id}`}
                x={m.x}
                y={m.y}
                width={m.w}
                height={m.h}
                rx={7}
                fill={PARTS.attention.color}
                fillOpacity={0.12}
                stroke={PARTS.attention.color}
                strokeWidth={1.5}
              />
              <text
                x={m.x + m.w / 2}
                y={m.y + m.h / 2 + 4}
                textAnchor="middle"
                {...code}
                fontWeight={600}
              >
                {m.label}
              </text>
            </g>
          ))}
          <text className="learned" x={EMB.x + EMB.w / 2} y={148} textAnchor="middle" {...muted}>
            3 learned matrices
          </text>
          <g className="strip-query">
            <NumberStrip x={X.key} y={QUERY_Y} values={QUERY} max={2} cellWidth={CELL} />
          </g>
          <text className="name-query" x={114} y={QUERY_Y + 14} {...strong}>
            query
          </text>
          <text className="means means-query" x={154} y={QUERY_Y + 14} {...muted}>
            what I’m looking for
          </text>
          <text
            className="name-key"
            x={X.key + 2 * CELL}
            y={HEAD_Y}
            textAnchor="middle"
            {...strong}
          >
            key
          </text>
          <text className="means means-key" x={X.chip} y={WORK_TEXT_Y - 6} {...muted}>
            what I can be found by
          </text>
          <text
            className="name-value"
            x={X.value + 2 * VALUE_CELL}
            y={HEAD_Y}
            textAnchor="middle"
            {...strong}
          >
            value
          </text>
          <text
            className="means means-value"
            x={316}
            y={WORK_TEXT_Y - 6}
            textAnchor="end"
            {...muted}
          >
            what I hand over
          </text>
          {ROWS.map((r, i) => (
            <g key={r.name}>
              <g className="strip-key">
                <NumberStrip x={X.key} y={rowY(i)} values={r.key} max={2} cellWidth={CELL} />
              </g>
              <g className={`value-${i}`}>
                <g className="strip-value">
                  <NumberStrip
                    x={X.value}
                    y={rowY(i)}
                    values={r.value}
                    max={10}
                    cellWidth={VALUE_CELL}
                  />
                </g>
              </g>
            </g>
          ))}

          {/* fuzzy-map */}
          {ROWS.map((r, i) => (
            <g key={r.name} className="match">
              <path
                className={i === 0 ? 'match-hit' : 'match-rest'}
                d={`M${X.key + 4 * CELL + 5} ${rowY(i) + H / 2} H${X.value - 5}`}
                {...line}
                stroke={accent}
                strokeWidth={i === 0 ? 6 : 2}
              />
            </g>
          ))}
          <text className="note-hash" x={X.key} y={WORK_TEXT_Y} {...strong}>
            hash map: one hit
          </text>
          <text className="note-fuzzy" x={X.chip} y={WORK_TEXT_Y} {...strong}>
            attention: some of each
          </text>
          <g className="blend-slot">
            <rect
              x={X.value}
              y={WORK_Y + 6}
              width={4 * VALUE_CELL}
              height={H}
              fill="none"
              stroke={accent}
              strokeWidth={1.25}
              strokeDasharray="4 3"
            />
            <text x={X.value + 2 * VALUE_CELL} y={WORK_TEXT_Y + 6} textAnchor="middle" {...strong}>
              blend
            </text>
          </g>
          {ROWS.map((r, i) => (
            <path
              key={r.name}
              className="blend-in"
              d={`M${X.value + (i + 0.5) * VALUE_CELL} 130 V${WORK_Y + 4}`}
              {...line}
              stroke={accent}
              strokeWidth={i === 0 ? 6 : 2}
            />
          ))}

          {/* dot-product, other-scores */}
          <g className="pair">
            <rect x={X.key} y={QUERY_Y} width={CELL} height={H} {...ring} />
            <rect className="pair-key" x={X.key} y={rowY(0)} width={CELL} height={H} {...ring} />
          </g>
          <text className="dot-label" x={X.chip} y={WORK_TEXT_Y} {...code}>
            q·k
          </text>
          <text className="head-score" x={X.score} y={HEAD_Y} textAnchor="middle" {...strong}>
            score
          </text>
          {ROWS.map((r, i) => (
            <g key={r.name}>
              <g className={`work-${i}`}>
                {r.products.map((p, n) => (
                  <text
                    key={n}
                    className={`product-${i}-${n}`}
                    x={X.key + (n + 0.5) * CELL}
                    y={WORK_TEXT_Y}
                    textAnchor="middle"
                    {...code}
                    fontWeight={700}
                  >
                    {p}
                  </text>
                ))}
                <g className={`plus-${i}`}>
                  {[1, 2, 3].map((n) => (
                    <text
                      key={n}
                      x={X.key + n * CELL}
                      y={WORK_TEXT_Y}
                      textAnchor="middle"
                      {...code}
                      fill="var(--tm-muted)"
                    >
                      +
                    </text>
                  ))}
                </g>
                <g className={`sum-${i}`}>
                  <text x={X.score - 14} y={WORK_TEXT_Y} textAnchor="middle" {...code}>
                    =
                  </text>
                  <text className={`sum-num-${i}`} x={X.score} y={WORK_TEXT_Y} {...number}>
                    {r.score}
                  </text>
                </g>
              </g>
              <text className={`score-${i}`} x={X.score} y={rowY(i) + 14} {...number}>
                {r.score}
              </text>
            </g>
          ))}
          <rect
            className="best"
            x={X.score - 11}
            y={rowY(0)}
            width={22}
            height={H}
            rx={6}
            {...ring}
            stroke={accent}
          />

          {/* scale-scores */}
          <g className="width">
            <path
              className="width-bracket"
              d={`M${X.key} 19 V15 H${X.key + 4 * CELL} V19`}
              {...line}
              stroke="var(--tm-text)"
            />
            <text
              className="width-label"
              x={X.key + 2 * CELL}
              y={12}
              textAnchor="middle"
              {...strong}
            >
              width 4
            </text>
          </g>
          <text className="head-scaled" x={X.scaled} y={HEAD_Y} textAnchor="middle" {...strong}>
            ÷√4
          </text>
          <g className="root-line">
            <text className="root" x={X.key} y={WORK_TEXT_Y} {...code}>
              √width
            </text>
            <text className="root-four" x={X.key + monoWidth('√width ')} y={WORK_TEXT_Y} {...code}>
              = √4
            </text>
            <text
              className="root-two"
              x={X.key + monoWidth('√width = √4 ')}
              y={WORK_TEXT_Y}
              {...code}
              fontWeight={700}
            >
              = 2
            </text>
            <text className="root-real" x={X.key} y={NOTE_Y} {...muted}>
              Qwen3-8B: √128 ≈ 11.3
            </text>
          </g>
          {ROWS.map((r, i) => (
            <text key={r.name} className="scaled" x={X.scaled} y={rowY(i) + 14} {...number}>
              {r.scaled}
            </text>
          ))}

          {/* softmax */}
          <text
            className="head-exp"
            x={X.weight + WEIGHT_W / 2}
            y={HEAD_Y}
            textAnchor="middle"
            {...strong}
          >
            exp
          </text>
          <text
            className="head-weight"
            x={X.weight + WEIGHT_W / 2}
            y={HEAD_Y}
            textAnchor="middle"
            {...strong}
          >
            weight
          </text>
          {ROWS.map((r, i) => (
            <g key={r.name}>
              <text
                className="exp"
                x={X.weight + WEIGHT_W / 2}
                y={rowY(i) + 14}
                textAnchor="middle"
                {...code}
              >
                {r.exp.toFixed(1)}
              </text>
              <g className="weight">
                <text
                  x={X.weight + WEIGHT_W / 2}
                  y={rowY(i) + 10}
                  textAnchor="middle"
                  {...code}
                  fontWeight={700}
                >
                  {WEIGHTS[i]?.toFixed(2)}
                </text>
                <rect
                  x={X.weight}
                  y={rowY(i) + 14}
                  width={WEIGHT_W}
                  height={6}
                  fill={accent}
                  fillOpacity={0.15}
                />
                <rect
                  className="weight-bar"
                  x={X.weight}
                  y={rowY(i) + 14}
                  width={WEIGHT_W * (WEIGHTS[i] ?? 0)}
                  height={6}
                  fill={accent}
                />
              </g>
            </g>
          ))}
          <g className="total">
            <text x={X.chip} y={WORK_TEXT_Y} {...muted}>
              total
            </text>
            <text x={X.key} y={WORK_TEXT_Y} {...code}>
              {ROWS.map((r) => r.exp.toFixed(1)).join(' + ')} = {TOTAL.toFixed(1)}
            </text>
          </g>
          <text className="softmax-note" x={X.key} y={NOTE_Y} {...muted}>
            softmax = exp ÷ total
          </text>
          <g className="sum-line">
            {sumBars.map((bar, i) => (
              <rect
                key={bar.name}
                className={`sum-bar-${i}`}
                x={bar.x}
                y={WORK_Y}
                width={bar.w}
                height={H}
                fill={accent}
                fillOpacity={0.35}
                stroke={accent}
              />
            ))}
            <rect
              className="sum-frame"
              x={X.key}
              y={WORK_Y}
              width={SUM_W}
              height={H}
              {...ring}
              strokeWidth={1.25}
            />
            <text
              className="sum-bug"
              x={X.key + (sumBars[0]?.w ?? 0) / 2}
              y={WORK_TEXT_Y}
              textAnchor="middle"
              {...strong}
            >
              bug 79%
            </text>
            <text
              className="sum-one"
              x={X.key + SUM_W + 5}
              y={WORK_TEXT_Y}
              {...code}
              fontWeight={700}
            >
              = 1
            </text>
          </g>

          {/* blend-values */}
          {ROWS.map((r, i) => (
            <text
              key={r.name}
              className="times"
              x={X.times}
              y={rowY(i) + 14}
              textAnchor="middle"
              {...code}
            >
              ×
            </text>
          ))}
          <g className="blend-out">
            <NumberStrip x={X.value} y={WORK_Y} values={BLEND} max={10} cellWidth={VALUE_CELL} />
            <text x={X.value - 5} y={WORK_TEXT_Y} textAnchor="end" {...strong}>
              blend
            </text>
          </g>
          <rect
            className="blend-mostly"
            x={X.value}
            y={WORK_Y}
            width={VALUE_CELL}
            height={H}
            {...ring}
          />
          <path
            className="back"
            d={`M171 150 H${X.chip + itW / 2} V134`}
            {...line}
            stroke={accent}
            strokeWidth={2.5}
          />
          <path
            className="back-head"
            d={`M${X.chip + itW / 2 - 5} 136 l5 -7 l5 7 Z`}
            fill={accent}
          />
          <text className="back-label" x={98} y={165} textAnchor="middle" {...strong}>
            added to “it”
          </text>
        </g>
        <DataBadge className="toy-badge" kind="toy" x={316 - BADGE_W} y={2} />

        {/* full-grid, causal-mask */}
        <DataBadge className="real-badge" kind="real" x={316 - BADGE_W} y={2} />
        <AttentionGrid className="grid" cell={GRID.cell} />
        <g className="own-row">
          <rect
            className="own-row-ring"
            x={GRID.x}
            y={GRID.y + IT * GRID.cell}
            width={GRID.cell * PROMPT.length}
            height={GRID.cell}
            {...ring}
          />
          <g className="panel-own">
            <text x={PANEL_X} y={GRID.y + IT * GRID.cell + 10} {...strong}>
              the row we did
            </text>
            <text x={PANEL_X} y={GRID.y + IT * GRID.cell + 25} {...strong}>
              by hand
            </text>
          </g>
        </g>
        <g className="panel">
          <text className="panel-rows" x={PANEL_X} y={46} {...muted}>
            row = a query
          </text>
          <text className="panel-cols" x={PANEL_X} y={62} {...muted}>
            column = a key
          </text>
          <text className="panel-size" x={PANEL_X} y={92} {...strong} fontSize={14}>
            12 × 12 scores
          </text>
          <text className="panel-future" x={PANEL_X} y={92} {...strong} fontSize={14}>
            future: masked
          </text>
          <text className="masked-score" x={PANEL_X} y={114} {...code} fontSize={14}>
            score −∞
          </text>
          <text className="masked-weight" x={PANEL_X} y={134} {...code} fontSize={14}>
            weight 0
          </text>
        </g>
        {[
          { name: 'masked-score', inner: 'minus-inf', text: '−∞' },
          { name: 'zero', inner: undefined, text: '0' },
        ].map(({ name, inner, text }) => (
          <g key={name} className={name}>
            <text
              className={inner}
              x={GRID.x + 8.5 * GRID.cell}
              y={GRID.y + 3.5 * GRID.cell + 5}
              {...number}
              fontSize={36}
              stroke="var(--tm-surface)"
              strokeWidth={5}
              paintOrder="stroke"
            >
              {text}
            </text>
          </g>
        ))}

        {/* one-liner */}
        <text className="shape-weights" x={58} y={18} textAnchor="middle" {...code}>
          [12, 12]
        </text>
        <text className="shape-weights" x={58} y={113} textAnchor="middle" {...strong}>
          weights
        </text>
        {[
          { name: 'v', x: V_X, sign: '@', label: 'values', seed: 100 },
          { name: 'out', x: OUT_X, sign: '=', label: 'output', seed: 0.5 },
        ].map(({ name, x, sign, label, seed }) => (
          <g key={name} className={`${name}-part`}>
            <text x={x - 15} y={SMALL.y + SMALL.size / 2 + 5} {...number}>
              {sign}
            </text>
            <text x={x + SMALL.size / 2} y={18} textAnchor="middle" {...code}>
              [12, 128]
            </text>
            <text x={x + SMALL.size / 2} y={113} textAnchor="middle" {...strong}>
              {label}
            </text>
            {PROMPT.map((_, i) => (
              <VectorStrip
                key={i}
                className={`${name}-strip`}
                x={x}
                y={SMALL.y + i * 6}
                width={SMALL.size}
                height={5}
                seed={i + seed}
              />
            ))}
          </g>
        ))}
        <text
          className="code"
          x={CODE.x}
          y={CODE.y}
          {...code}
          fontSize={CODE.font}
          fontWeight={600}
        >
          {LINE}
        </text>
        {STEPS.map(({ name, x, w }, i) => (
          <g key={name}>
            <path
              className={`step-line-${i}`}
              d={`M${x} 147 H${x + w}`}
              {...line}
              stroke={accent}
              strokeWidth={3}
            />
            <text
              className={`step-name-${i}`}
              x={Math.min(x + w / 2, 294)}
              y={163}
              textAnchor="middle"
              {...strong}
            >
              {name}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}
