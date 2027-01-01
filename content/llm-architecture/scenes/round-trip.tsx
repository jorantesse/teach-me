// Scene 1 — round-trip: config + weights → tokens → vectors → blocks → scores → loop.
import { useSceneTimeline } from '@teach-me/player';
import {
  CHIP_H,
  DRAWN_LINE,
  MONO,
  PARTS,
  PROMPT,
  PartBox,
  TokenChip,
  VectorStrip,
  chipRow,
  chipWidth,
  monoWidth,
  narrationCues,
} from '../visuals';

const ROWS = PROMPT.map((_, i) => i);
const BUG = 1;
const IT = 8;
const LAST = PROMPT.length - 1;

// two-files
const CONFIG = [
  'hidden_size: 4096',
  'num_hidden_layers: 36',
  'num_attention_heads: 32',
  'vocab_size: 151936',
];
const WEIGHT_ROWS = 9;

// pure-function, append-loop, greedy-result: the token rows and the model form one loop.
const LOOP = 'M30 54 V92 H290 V56';
/** Same route without the part behind the model box, so it doesn't show while the box fades. */
const LOOP_LINE = 'M30 54 V92 H100 M220 92 H290 V56';
const MODEL = { x: 100, y: 68, w: 120, h: 48 };
const ROW_Y = { prompt: 10, generated: 32 };
const ROW_X = 8;
const GENERATED = ['code', 'that', 'is', 'called', 'by', 'my', 'code'];
/** Call 1 produced the first generated token on screen; each lap is one further call. */
const LAPS = GENERATED.slice(1).map((_, i) => i);
const promptX = chipRow(
  PROMPT.map((t) => t.text),
  ROW_X,
);
const generatedX = chipRow(GENERATED, ROW_X);

// split-tokens: two large lines of six tokens.
const BIG = 1.5;
const LINE_Y = [30, 94];
const LINES = [PROMPT.slice(0, 6), PROMPT.slice(6)];
const big = LINES.flatMap((line, l) => {
  const y = LINE_Y[l] ?? 0;
  const texts = line.map((t) => t.text);
  const gap = 6;
  const width = texts.reduce((sum, t) => sum + chipWidth(t) * BIG + gap, -gap);
  const split = chipRow(texts, 160 - width / 2, gap, BIG);
  // As plain text, before the split: words one space apart, no space before the comma.
  const sentence = texts.join(' ').replace(' ,', ',');
  const left = 160 - monoWidth(sentence, 12 * BIG) / 2;
  let chars = 0;
  return texts.map((t, i) => {
    if (i > 0 && t !== ',') chars += 1;
    const plainX = left + monoWidth(' '.repeat(chars), 12 * BIG) - 3 * BIG;
    chars += t.length;
    const x = split[i] ?? 0;
    return { x, y, plainX, idX: x + (chipWidth(t) * BIG) / 2 };
  });
});

// embed-lookup: ids → table rows → vectors. The table is schematic, but sorted by id,
// so the two " is" and two " in" really do share a row.
const COL = { y: 18, pitch: 13, idX: 63 };
const TABLE = { x: 108, w: 64, y: 18, pitch: 8, h: 156 };
const OUT = { x: 200, w: 112, h: 10 };
const SORTED_IDS = [...new Set(PROMPT.map((t) => t.id))].sort((a, b) => a - b);
const tableRow = (id: number) => SORTED_IDS.indexOf(id) * 2;
const tableRowY = (r: number) => TABLE.y + 3 + r * TABLE.pitch;
const rowY = (i: number) => COL.y + i * COL.pitch;
const midY = (i: number) => rowY(i) + 6;

// same-bug
const SAME = { x: 64, y: 80, scale: 1.7 };

// block-stack
const MATRIX = { w: 72, h: 8, y: 37, pitch: 9.5, inX: 10, hideX: 118, outX: 238 };
const BLOCK = { x: 104, y: 36, w: 100, h: 116 };
const matrixY = (i: number) => MATRIX.y + i * MATRIX.pitch;

// score-vocab: measured logits (outline.md, "Reference data").
const SCORES = [
  { word: 'code', score: 20.81, y: 24 },
  { word: 'problem', score: 20.14, y: 46 },
  { word: 'test', score: 19.72, y: 68 },
  { word: 'system', score: 19.44, y: 90 },
  { word: 'kitchen', score: 11.41, y: 130 },
];
const LABEL_END = 198;
const BAR = { x: 204, perPoint: 3.4, h: 10 };
const codeChip = { x: LABEL_END - chipWidth('code'), y: 24 - CHIP_H / 2 };

export function RoundTripAnimation() {
  const ref = useSceneTimeline<SVGSVGElement>((tl, segments) => {
    const { at, dur } = narrationCues(segments);
    /** First appearance of an element (also hides it from the start). */
    const show = (
      target: string | string[],
      seg: string,
      pos: number,
      seconds = 0.4,
      stagger = 0,
    ) =>
      tl.fromTo(
        target,
        { opacity: 0 },
        { opacity: 1, duration: dur(seg, seconds), stagger: dur(seg, stagger) },
        pos,
      );
    const fade = (target: string | string[], opacity: number, seg: string, pos: number) =>
      tl.to(target, { opacity, duration: dur(seg, 0.35) }, pos);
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
    /** One more call: a pulse runs through the model and its token joins the end of the list. */
    const lap = (n: number, seg: string, pos: number, seconds: number) => {
      const end = pos + dur(seg, seconds);
      tl.fromTo(
        `.lap-${n}`,
        { strokeDashoffset: 12 },
        { strokeDashoffset: -100, duration: end - pos, ease: 'none' },
        pos,
      ).fromTo(
        `.gen-${n + 1}`,
        { opacity: 0, x: 262, y: ROW_Y.generated },
        {
          opacity: 1,
          x: generatedX[n + 1] ?? 0,
          duration: dur(seg, Math.min(0.35, seconds / 2)),
          ease: 'power2.out',
        },
        end - dur(seg, 0.08),
      );
      if (n > 0) {
        tl.set(`.call-${n - 1}`, { opacity: 0 }, pos)
          .set(`.call-${n}`, { opacity: 0 }, 0)
          .set(`.call-${n}`, { opacity: 1 }, pos);
      }
    };

    // two-files — the config types itself in, then the weights fill up.
    let s = 'two-files';
    show('.config', s, at(s));
    show('.config-line', s, at(s, 'a page of JSON'), 0.3, 0.3);
    show('.weights', s, at(s, 'a big file'));
    show('.weight-row', s, at(s, 'a big file', 0.3), 0.25, 0.18);
    show('.model-name', s, at(s, 'This one'));
    show('.count', s, at(s, 'eight billion'));
    show('.bytes', s, at(s, 'sixteen'));

    // pure-function — both files collapse into model(); the loop closes around it.
    s = 'pure-function';
    fade(['.model-name', '.count', '.bytes'], 0, s, at(s));
    const collapse = { scale: 0.25, opacity: 0, duration: dur(s, 0.7), ease: 'power2.in' };
    tl.to('.config', { ...collapse, x: 112, y: 70, svgOrigin: '0 0' }, at(s));
    tl.to('.weights', { ...collapse, x: 108, y: 70, svgOrigin: '0 0' }, at(s));
    show(['.model', '.model-files'], s, at(s, undefined, 0.6));
    show('.blank', s, at(s, undefined, 0.9), 0.3, 0.06);
    show(['.while', '.code-line'], s, at(s, 'a loop'));
    draw('.loop', s, at(s, 'a loop'), 1);
    show(['.loop-head', '.loop-in', '.loop-out'], s, at(s, 'a loop', 0.9), 0.3);

    // split-tokens — the sentence follows the voice, breaks into chips, chips get ids.
    s = 'split-tokens';
    fade(
      ['.model', '.model-files', '.blank', '.while', '.code-line', '.loop', '.loop-head'],
      0,
      s,
      at(s),
    );
    fade(['.loop-in', '.loop-out'], 0, s, at(s));
    const split = at(s, 'splits into');
    const spoken = at(s, '"The bug');
    big.forEach((b, i) => {
      const chip = `.chip-${i}`;
      tl.set(chip, { x: b.plainX, y: b.y, scale: BIG, svgOrigin: '0 0' }, 0)
        .fromTo(
          chip,
          { opacity: 0 },
          { opacity: 1, duration: dur(s, 0.2) },
          spoken + ((split - spoken) * 0.85 * i) / PROMPT.length,
        )
        .to(chip, { x: b.x, duration: dur(s, 0.6), ease: 'power2.out' }, split)
        .set(`.id-${i}`, { x: b.idX, y: b.y + 40, scale: 1.2, svgOrigin: '0 0' }, 0);
    });
    show('.prompt-chip .chip-box', s, split + dur(s, 0.2), 0.4);
    show('.id', s, at(s, 'each an integer'), 0.25, 0.08);
    show('.vocab-note', s, at(s, 'a vocabulary'));

    // embed-lookup — chips line up as an index column; one lookup slowly, then the rest.
    s = 'embed-lookup';
    fade('.vocab-note', 0, s, at(s));
    // Down into separate rows first, then left: the chips never cross.
    const step = { duration: dur(s, 0.5), ease: 'power2.inOut' };
    tl.to('.id', { opacity: 0, duration: dur(s, 0.2) }, at(s));
    ROWS.forEach((i) => {
      tl.to(`.chip-${i}`, { ...step, y: rowY(i) - 2, scale: 1 }, at(s, undefined, 0.1))
        .to(`.chip-${i}`, { ...step, x: 8 }, at(s, undefined, 0.6))
        .set(`.id-${i}`, { x: COL.idX, y: midY(i) + 4, scale: 1 }, at(s, undefined, 0.3));
    });
    tl.to('.id', { opacity: 1, duration: dur(s, 0.3) }, at(s, undefined, 0.95));
    // Slightly flatter chips, so twelve fit below each other.
    tl.to('.prompt-chip .chip-box', { attr: { y: 2, height: 12 }, ...step }, at(s, undefined, 0.1));
    show(['.table', '.table-size'], s, at(s, undefined, 0.8));
    const lookup = (rows: number[], pos: number, stagger: number) =>
      rows.forEach((i, n) => {
        const t = pos + dur(s, n * stagger);
        draw(`.pick-in-${i}`, s, t, 0.4);
        show(`.pick-row-${i}`, s, t + dur(s, 0.35), 0.2);
        draw(`.pick-out-${i}`, s, t + dur(s, 0.45), 0.3);
        tl.fromTo(
          `.vec-${i}`,
          { opacity: 0, x: OUT.x + 6, y: rowY(i) + 1, scale: 1, svgOrigin: '0 0' },
          { opacity: 1, x: OUT.x, duration: dur(s, 0.35) },
          t + dur(s, 0.65),
        );
      });
    lookup([BUG], at(s, 'picks a row', 0.2), 0);
    show('.lookup-code', s, at(s, 'an array lookup'));
    fade('.lookup-code', 0, s, at(s, 'Out come', -0.4));
    lookup(
      ROWS.filter((i) => i !== BUG),
      at(s, 'Out come'),
      0.11,
    );
    show('.vec-shape', s, at(s, 'about four'));

    // same-bug — two sentences, one vector.
    s = 'same-bug';
    fade(
      ['.prompt-chip', '.id', '.table', '.table-size', '.pick', '.vec-shape', '.vec-other'],
      0,
      s,
      at(s),
    );
    tl.to(
      `.vec-${BUG}`,
      {
        x: SAME.x,
        y: SAME.y,
        scale: SAME.scale,
        duration: dur(s, 0.7),
        ease: 'power2.inOut',
      },
      at(s, undefined, 0.35),
    );
    show('.software', s, at(s, '"bug"'));
    draw('.software-link', s, at(s, 'has the'), 0.4);
    show('.same-index', s, at(s, 'same vector'));
    show('.insect', s, at(s, 'whether'));
    draw('.insect-link', s, at(s, "it's software"), 0.4);
    show('.same-note', s, at(s, 'or an insect', -0.1), 0.3);

    // block-stack — the matrix goes in, a new one of the same shape comes out.
    s = 'block-stack';
    fade(
      [`.vec-${BUG}`, '.software', '.insect', '.software-link', '.insect-link', '.same-label'],
      0,
      s,
      at(s),
    );
    show(['.matrix-in', '.block'], s, at(s, undefined, 0.35));
    show('.block-copy', s, at(s, 'thirty-six'), 0.25, 0.12);
    show('.times', s, at(s, 'thirty-six'), 0.3);
    show('.block-part', s, at(s, 'same structure'), 0.35, 0.25);
    show('.shape-in', s, at(s, 'Twelve vectors'), 0.3);
    const enter = at(s, 'different weights');
    const leave = at(s, 'twelve out', -0.2);
    tl.fromTo(
      '.matrix-moving',
      { x: MATRIX.inX },
      { x: MATRIX.hideX, duration: dur(s, 0.8), ease: 'power1.in' },
      enter,
    )
      .set('.matrix-moving', { opacity: 0 }, enter + dur(s, 0.8))
      .fromTo(
        '.layer-count',
        { textContent: 1 },
        {
          textContent: 36,
          snap: { textContent: 1 },
          duration: leave - enter - dur(s, 0.4),
          ease: 'none',
        },
        enter + dur(s, 0.4),
      );
    show('.layer-label', s, enter, 0.3);
    tl.set('.matrix-out', { opacity: 0 }, 0)
      .set('.matrix-out', { opacity: 1 }, leave)
      .fromTo(
        '.out-strip',
        { x: MATRIX.hideX, scale: 1, svgOrigin: '0 0' },
        { x: MATRIX.outX, duration: dur(s, 0.7), ease: 'power1.out' },
        leave,
      );
    show('.shape-out', s, at(s, 'same shape', -0.1), 0.3);

    show('.stream-label', s, at(s, 'residual stream'));
    // One row, followed through the stack: in at the left, out with context at the right.
    const watch = at(s, 'Watch the row');
    fade('.row-other', 0.25, s, watch);
    show('.it-in', s, watch, 0.3);
    tl.set('.it-moving', { opacity: 0 }, 0)
      .set('.it-moving', { opacity: 1 }, at(s, 'each block'))
      .fromTo(
        '.it-moving',
        { x: MATRIX.inX },
        { x: MATRIX.hideX, duration: dur(s, 0.8), ease: 'power1.in' },
        at(s, 'each block'),
      )
      .set('.it-moving', { opacity: 0 }, at(s, 'each block', 0.8));
    show('.it-out', s, at(s, 'clues'), 0.3);

    // score-vocab — only the last vector continues; it fans out into scores.
    s = 'score-vocab';
    fade(
      [
        '.stream-label',
        '.it-in',
        '.it-out',
        '.block',
        '.block-copy',
        '.times',
        '.matrix-in',
        '.out-other',
        '.shape',
        '.layer-label',
      ],
      0,
      s,
      at(s),
    );
    fade('.row-other', 1, s, at(s));
    tl.to(
      '.out-last',
      {
        x: 10,
        y: 40 - 1.6 * matrixY(LAST),
        scale: 1.6,
        duration: dur(s, 0.8),
        ease: 'power2.inOut',
      },
      at(s, undefined, 0.35),
    );
    show('.last-label', s, at(s, 'turns the'));
    show(['.output', '.output-size'], s, at(s, undefined, 1.1));
    draw('.output-in', s, at(s, 'the last vector'), 0.4);
    const scores = at(s, 'into a score');
    draw('.fan', s, scores, 0.4, 0.1);
    show('.score-word', s, scores + dur(s, 0.3), 0.3, 0.12);
    tl.fromTo(
      '.score-bar',
      { attr: { width: 0 } },
      {
        attr: { width: (i: number) => (SCORES[i]?.score ?? 0) * BAR.perPoint },
        duration: dur(s, 0.7),
        stagger: dur(s, 0.12),
        ease: 'power2.out',
      },
      scores + dur(s, 0.3),
    );
    show('.score-value', s, scores + dur(s, 0.8), 0.3, 0.12);
    show('.score-rest', s, at(s, 'every token'));
    tl.set('.gen-0', { x: codeChip.x, y: codeChip.y }, 0);
    show('.gen-0', s, at(s, 'The highest'), 0.3);
    tl.to('.score-word-0', { opacity: 0, duration: dur(s, 0.2) }, at(s, 'The highest'));
    tl.to(
      '.score-bar-0',
      { attr: { 'fill-opacity': 1 }, duration: dur(s, 0.3) },
      at(s, 'The highest'),
    );

    // append-loop — the winner joins the tokens; the longer list goes round again.
    s = 'append-loop';
    fade(['.scores', '.out-last', '.last-label', '.output', '.output-size'], 0, s, at(s));
    fade(['.output-in', '.fan'], 0, s, at(s));
    tl.to(
      '.gen-0',
      { x: ROW_X, y: ROW_Y.generated, duration: dur(s, 0.8), ease: 'power2.inOut' },
      at(s, undefined, 0.35),
    );
    ROWS.forEach((i) =>
      tl.set(`.chip-${i}`, { x: promptX[i] ?? 0, y: ROW_Y.prompt }, at(s, undefined, 0.01)),
    );
    tl.set('.prompt-chip .chip-box', { attr: { y: 0, height: CHIP_H } }, at(s, undefined, 0.01));
    fade('.prompt-chip', 1, s, at(s, undefined, 1.05));
    const again = at(s, 'call the function');
    fade(['.model', '.loop', '.loop-head', '.loop-out', '.while', '.code-line'], 1, s, again);
    show('.call-0', s, again, 0.35);
    lap(0, s, again + dur(s, 0.35), 1.4);
    lap(1, s, at(s, 'is all of'), 1.4);

    // greedy-result — four quick laps finish the sentence, then an underline reads it.
    s = 'greedy-result';
    const quote = at(s, 'it is in');
    const pace = (quote - at(s)) / dur(s, 1) / 4.5;
    LAPS.slice(2).forEach((n, i) => lap(n, s, at(s, undefined, i * pace), pace));
    const read = (target: string, from: number, to: number) =>
      tl.fromTo(
        target,
        { strokeDashoffset: 100 },
        { strokeDashoffset: 0, duration: to - from, ease: 'none' },
        from,
      );
    read('.read-prompt', quote, at(s, 'code that'));
    read('.read-generated', at(s, 'code that'), at(s, 'code.', 0.3));
  });

  const line = {
    ...DRAWN_LINE,
    stroke: 'var(--tm-muted)',
    strokeWidth: 1.25,
  } as const;
  const muted = { fontSize: 12, fill: 'var(--tm-muted)' } as const;
  const strong = { fontSize: 12, fontWeight: 600, fill: 'var(--tm-text)' } as const;
  const code = { fontSize: 12, fontFamily: MONO, fill: 'var(--tm-text)' } as const;
  const card = { fill: 'var(--tm-bg)', stroke: 'var(--tm-muted)', strokeWidth: 1.25, rx: 6 };

  return (
    <svg
      ref={ref}
      viewBox="0 0 320 180"
      role="img"
      aria-label={
        'One round trip through Qwen3-8B. The prompt "The bug is not in my code, it is in the" ' +
        'becomes 12 token ids, each id picks a 4,096-number row from a table, 36 blocks turn the ' +
        '12 vectors into 12 new ones of the same shape, and the last vector becomes 151,936 ' +
        'scores. The highest score is "code". It is appended and the model is called again, ' +
        'which continues the sentence: "code that is called by my code".'
      }
    >
      <g aria-hidden="true">
        {/* two-files */}
        <text className="model-name" x={160} y={22} textAnchor="middle" {...strong} fontSize={16}>
          Qwen3-8B
        </text>
        <g className="config">
          <rect x={8} y={34} width={180} height={112} {...card} />
          <text x={16} y={52} {...strong}>
            config.json
          </text>
          {CONFIG.map((text, i) => (
            <text key={text} className="config-line" x={16} y={74 + i * 20} {...code}>
              {text}
            </text>
          ))}
        </g>
        <g className="weights">
          <rect x={198} y={34} width={114} height={112} {...card} />
          <text x={206} y={52} {...strong}>
            weights
          </text>
          {Array.from({ length: WEIGHT_ROWS }, (_, i) => (
            <VectorStrip
              key={i}
              className="weight-row"
              x={206}
              y={132 - i * 9}
              width={98}
              height={9}
              cells={14}
              seed={i + 40}
              color="var(--tm-muted)"
            />
          ))}
        </g>
        <text className="count" x={34} y={168} {...strong} fontSize={14}>
          8.19 billion numbers
        </text>
        <text className="bytes" x={184} y={168} {...strong} fontSize={14}>
          × 2 bytes ≈ 16 GB
        </text>

        {/* the loop */}
        {Array.from({ length: 7 }, (_, i) => (
          <rect
            key={i}
            className="blank"
            x={20 + i * 41}
            y={24}
            width={34}
            height={CHIP_H}
            rx={3}
            fill="var(--tm-bg)"
            stroke="var(--tm-muted)"
          />
        ))}
        <path className="loop" d={LOOP_LINE} {...line} strokeWidth={2} />
        {LAPS.map((n) => (
          <path
            key={n}
            className={`lap-${n}`}
            d={LOOP}
            pathLength={100}
            strokeDasharray="12 200"
            fill="none"
            stroke="var(--tm-accent)"
            strokeWidth={5}
          />
        ))}
        <path className="loop-head" d="M284 58 L290 50 L296 58 Z" fill="var(--tm-muted)" />
        <text className="loop-in" x={14} y={110} {...muted}>
          tokens
        </text>
        <text className="loop-out" x={308} y={110} textAnchor="end" {...muted}>
          top score
        </text>
        <g className="model">
          <rect
            x={MODEL.x}
            y={MODEL.y}
            width={MODEL.w}
            height={MODEL.h}
            rx={6}
            fill="var(--tm-surface)"
            stroke="var(--tm-text)"
            strokeWidth={2}
          />
          <text x={160} y={88} textAnchor="middle" {...code} fontSize={16} fontWeight={700}>
            model()
          </text>
        </g>
        <text className="model-files" x={160} y={106} textAnchor="middle" {...muted}>
          config + weights
        </text>
        {LAPS.map((n) => (
          <g key={n} className={`call-${n}`}>
            <text x={14} y={110} {...strong}>
              {PROMPT.length + n + 1} tokens
            </text>
            <text x={160} y={106} textAnchor="middle" {...strong}>
              call {n + 2}
            </text>
          </g>
        ))}
        <text className="while" x={16} y={144} {...code}>
          while True:
        </text>
        <text className="code-line" x={16 + monoWidth('    ')} y={162} {...code}>
          tokens.append(argmax(model(tokens)))
        </text>

        {/* embed-lookup */}
        {PROMPT.map((t, i) => {
          const y = tableRowY(tableRow(t.id));
          const bold = i === BUG ? { stroke: PARTS.embedding.color, strokeWidth: 2 } : {};
          return (
            <g key={i} className="pick">
              <path
                className={`pick-in-${i}`}
                d={`M81 ${midY(i)} L${TABLE.x} ${y}`}
                {...line}
                {...bold}
              />
              <path
                className={`pick-out-${i}`}
                d={`M${TABLE.x + TABLE.w} ${y} L${OUT.x - 2} ${midY(i)}`}
                {...line}
                {...bold}
              />
            </g>
          );
        })}
        <g className="table">
          {Array.from({ length: TABLE.h / TABLE.pitch }, (_, r) => (
            <rect
              key={r}
              x={TABLE.x}
              y={TABLE.y + r * TABLE.pitch}
              width={TABLE.w}
              height={6}
              fill={PARTS.embedding.color}
              fillOpacity={0.22}
            />
          ))}
          {PROMPT.map((t, i) => (
            <rect
              key={i}
              className={`pick-row-${i}`}
              x={TABLE.x}
              y={TABLE.y + tableRow(t.id) * TABLE.pitch}
              width={TABLE.w}
              height={6}
              fill={PARTS.embedding.color}
            />
          ))}
        </g>
        <text className="table-size" x={140} y={11} textAnchor="middle" {...strong}>
          151,936 × 4,096
        </text>
        <text className="vec-shape" x={OUT.x + OUT.w / 2} y={11} textAnchor="middle" {...code}>
          [12, 4096]
        </text>
        <text className="lookup-code" x={256} y={104} textAnchor="middle" {...code} fontSize={15}>
          table[9876]
        </text>
        {PROMPT.map((t, i) => (
          <VectorStrip
            key={i}
            className={`vec-${i}${i === BUG ? '' : ' vec-other'}`}
            width={OUT.w}
            height={OUT.h}
            seed={t.id}
          />
        ))}

        {/* split-tokens: the prompt's chips and ids */}
        {PROMPT.map((t, i) => (
          <TokenChip key={i} className={`prompt-chip chip-${i}`} text={t.text} />
        ))}
        {PROMPT.map((t, i) => (
          <text key={i} className={`id id-${i}`} textAnchor="middle" {...code}>
            {t.id}
          </text>
        ))}
        <text className="vocab-note" x={160} y={168} textAnchor="middle" {...muted} fontSize={14}>
          vocabulary: 151,936 entries
        </text>

        {/* same-bug */}
        {[
          { name: 'software', y: 20, end: 'code', link: 'M113 40 V76' },
          { name: 'insect', y: 142, end: 'soup', link: 'M113 138 V101' },
        ].map(({ name, y, end, link }) => (
          <g key={name}>
            <g className={name}>
              <text x={64} y={y + 12} {...code} fontSize={14}>
                the
              </text>
              <TokenChip text="bug" x={99} y={y} />
              <text x={134} y={y + 12} {...code} fontSize={14}>
                in my {end}
              </text>
            </g>
            <path className={`${name}-link`} d={link} {...line} strokeWidth={2} />
          </g>
        ))}
        <g className="same-label">
          <text className="same-index" x={254} y={72} textAnchor="end" {...code}>
            table[9876]
          </text>
          <text className="same-note" x={254} y={115} textAnchor="end" {...strong}>
            same 4,096 numbers
          </text>
        </g>

        {/* block-stack: matrices first, so they pass behind the block */}
        {['matrix-in', 'matrix-moving'].map((name) => (
          <g key={name} className="matrix-in">
            <g className={name === 'matrix-moving' ? name : undefined}>
              {PROMPT.map((t, i) => (
                <g key={i} className={i === IT ? undefined : 'row-other'}>
                  <VectorStrip
                    x={name === 'matrix-moving' ? 0 : MATRIX.inX}
                    y={matrixY(i)}
                    width={MATRIX.w}
                    height={MATRIX.h}
                    seed={t.id}
                  />
                </g>
              ))}
            </g>
          </g>
        ))}
        <g className="matrix-out">
          {ROWS.map((i) => (
            <g key={i} className={`out-strip ${i === LAST ? 'out-last' : 'out-other'}`}>
              {/* Seeded by position: in context, the two " is" are no longer the same vector. */}
              <g className={i === IT ? undefined : 'row-other'}>
                <VectorStrip y={matrixY(i)} width={MATRIX.w} height={MATRIX.h} seed={i + 0.5} />
              </g>
            </g>
          ))}
        </g>
        <g className="it-moving">
          <VectorStrip
            y={matrixY(IT)}
            width={MATRIX.w}
            height={MATRIX.h}
            seed={PROMPT[IT]?.id ?? 0}
          />
        </g>
        {(['in', 'out'] as const).map((side) => (
          <g key={side} className={`it-${side}`}>
            <rect
              x={(side === 'in' ? MATRIX.inX : MATRIX.outX) - 1.5}
              y={matrixY(IT) - 1.5}
              width={MATRIX.w + 3}
              height={MATRIX.h + 3}
              rx={2}
              fill="none"
              stroke="var(--tm-text)"
              strokeWidth={1.75}
            />
            <text
              x={side === 'in' ? MATRIX.inX + MATRIX.w + 4 : MATRIX.outX - 4}
              y={matrixY(IT) + 8}
              textAnchor={side === 'in' ? 'start' : 'end'}
              {...code}
              fontWeight={700}
            >
              it
            </text>
          </g>
        ))}
        {[3, 2, 1].map((n) => (
          <rect
            key={n}
            className="block-copy"
            x={BLOCK.x + n * 4}
            y={BLOCK.y - n * 4}
            width={BLOCK.w}
            height={BLOCK.h}
            {...card}
          />
        ))}
        <g className="block">
          <rect x={BLOCK.x} y={BLOCK.y} width={BLOCK.w} height={BLOCK.h} {...card} />
          <g className="block-part">
            <PartBox part="attention" x={109} y={44} width={90} height={46} />
          </g>
          <g className="block-part">
            <PartBox part="mlp" x={109} y={98} width={90} height={46} />
          </g>
        </g>
        <text className="times" x={160} y={17} textAnchor="middle" {...strong} fontSize={16}>
          × 36
        </text>
        <text className="shape shape-in" x={46} y={168} textAnchor="middle" {...code}>
          [12, 4096]
        </text>
        <text className="shape shape-out" x={274} y={168} textAnchor="middle" {...code}>
          [12, 4096]
        </text>
        <g className="layer-label">
          <text x={150} y={168} textAnchor="end" {...muted}>
            block
          </text>
          <text className="layer-count" x={156} y={168} {...strong}>
            36
          </text>
        </g>

        <text className="stream-label" x={312} y={16} textAnchor="end" {...strong}>
          residual stream
        </text>
        {/* score-vocab */}
        <text className="last-label" x={10} y={30} {...muted}>
          normalized last row
        </text>
        <path className="output-in" d="M67 56 V76" {...line} strokeWidth={2} />
        <g className="output">
          <PartBox part="embedding" x={10} y={78} width={124} height={36} label="Output matrix" />
        </g>
        <text className="output-size" x={72} y={131} textAnchor="middle" {...muted}>
          4,096 × 151,936
        </text>
        {SCORES.map(({ word, y }) => (
          <path key={word} className="fan" d={`M134 96 L141 ${y}`} {...line} />
        ))}
        <g className="scores">
          {SCORES.map(({ word, score, y }, i) => (
            <g key={word}>
              <text
                className={`score-word score-word-${i}`}
                x={LABEL_END - 3}
                y={y + 4}
                textAnchor="end"
                {...code}
              >
                {word}
              </text>
              <rect
                className={`score-bar score-bar-${i}`}
                x={BAR.x}
                y={y - BAR.h / 2}
                width={score * BAR.perPoint}
                height={BAR.h}
                fill="var(--tm-accent)"
                fillOpacity={0.45}
              />
              <text className="score-value" x={314} y={y + 4} textAnchor="end" {...muted}>
                {score.toFixed(2)}
              </text>
            </g>
          ))}
          <g className="score-rest">
            <text x={LABEL_END - 3} y={114} textAnchor="end" {...muted}>
              ⋮
            </text>
            <text x={BAR.x} y={164} textAnchor="middle" {...strong} fontSize={14}>
              151,936 scores
            </text>
          </g>
        </g>

        {/* append-loop, greedy-result */}
        <path
          className="read-prompt"
          d={`M${promptX[8] ?? 0} 29 H${(promptX[LAST] ?? 0) + chipWidth('the')}`}
          {...line}
          stroke="var(--tm-accent)"
          strokeWidth={2.5}
        />
        <path
          className="read-generated"
          d={`M${ROW_X} 51 H${(generatedX.at(-1) ?? 0) + chipWidth('code')}`}
          {...line}
          stroke="var(--tm-accent)"
          strokeWidth={2.5}
        />
        {GENERATED.map((text, i) => (
          <TokenChip key={i} className={`gen-${i}`} text={text} variant="generated" />
        ))}
      </g>
    </svg>
  );
}
