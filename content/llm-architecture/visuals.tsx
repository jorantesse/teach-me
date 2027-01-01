// Shared visual language for the llm-architecture lesson: token chips, vector strips,
// the attention grid, model parts (embedding / attention / MLP), and narration cues.
// Everything draws at local (0, 0) inside a <g>; place it with `x`/`y`, or leave those out
// and position it with GSAP (don't do both on one element).
import type { ReactNode, SVGProps } from 'react';
import type { SegmentTiming } from '@teach-me/player';

type GroupProps = Omit<SVGProps<SVGGElement>, 'x' | 'y' | 'width' | 'height'>;

const place = (x?: number, y?: number) =>
  x === undefined && y === undefined ? undefined : `translate(${x ?? 0} ${y ?? 0})`;

// ---------------------------------------------------------------------------
// Text
// ---------------------------------------------------------------------------

/** Tokens, ids, shapes and code are monospace, so their width is predictable on every platform. */
export const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, "DejaVu Sans Mono", monospace';
/** Smallest text size (viewBox units, 320 wide) that stays readable on a phone. */
export const MIN_FONT = 12;

/** Width of monospace text (advance is 0.6 em or slightly less in all fonts of the stack). */
export const monoWidth = (text: string, fontSize = MIN_FONT) => text.length * fontSize * 0.602;

// ---------------------------------------------------------------------------
// The running prompt
// ---------------------------------------------------------------------------

export interface Token {
  /** Without the leading space most tokens carry. */
  text: string;
  id: number;
}

/** The lesson's prompt as Qwen3-8B tokenizes it (measured; see outline.md, "Reference data"). */
export const PROMPT: readonly Token[] = [
  { text: 'The', id: 785 },
  { text: 'bug', id: 9876 },
  { text: 'is', id: 374 },
  { text: 'not', id: 537 },
  { text: 'in', id: 304 },
  { text: 'my', id: 847 },
  { text: 'code', id: 2038 },
  { text: ',', id: 11 },
  { text: 'it', id: 432 },
  { text: 'is', id: 374 },
  { text: 'in', id: 304 },
  { text: 'the', id: 279 },
];

// ---------------------------------------------------------------------------
// Token chip
// ---------------------------------------------------------------------------

export const CHIP_H = 16;
const CHIP_PAD = 3;

/** Width of a chip at scale 1. */
export const chipWidth = (text: string) => monoWidth(text) + 2 * CHIP_PAD;

/** Left edges of chips laid out in one row starting at `x`. `scale` is the chips' GSAP scale. */
export function chipRow(texts: readonly string[], x: number, gap = 2, scale = 1): number[] {
  let next = x;
  return texts.map((t) => {
    const left = next;
    next += chipWidth(t) * scale + gap;
    return left;
  });
}

export interface TokenChipProps extends GroupProps {
  text: string;
  x?: number;
  y?: number;
  /** 'prompt': thin neutral outline. 'generated': heavy accent outline and bold text. */
  variant?: 'prompt' | 'generated';
}

/**
 * One token. The box has class `chip-box` and the text `chip-text`, so scenes can animate them
 * separately. To enlarge a chip or strip, set `scale` and `svgOrigin: '0 0'` together in its first
 * tween or `set`, and leave `svgOrigin` out of later tweens: GSAP shifts an already moved element
 * when it sees the origin again.
 */
export function TokenChip({ text, x, y, variant = 'prompt', ...rest }: TokenChipProps) {
  const generated = variant === 'generated';
  const w = chipWidth(text);
  return (
    <g transform={place(x, y)} {...rest}>
      <rect
        className="chip-box"
        y={0} // Scenes tween it; GSAP needs a value to go back to.
        width={w}
        height={CHIP_H}
        rx={3}
        fill={generated ? 'var(--tm-accent)' : 'var(--tm-bg)'}
        fillOpacity={generated ? 0.16 : 1}
        stroke={generated ? 'var(--tm-accent)' : 'var(--tm-muted)'}
        strokeWidth={generated ? 1.75 : 0.75}
      />
      <text
        className="chip-text"
        x={w / 2}
        y={CHIP_H / 2 + 4}
        textAnchor="middle"
        fontFamily={MONO}
        fontSize={MIN_FONT}
        fontWeight={generated ? 700 : 500}
        fill="var(--tm-text)"
      >
        {text}
      </text>
    </g>
  );
}

// ---------------------------------------------------------------------------
// Vector strip
// ---------------------------------------------------------------------------

/** Deterministic 0..1 shade for cell `i` of the vector identified by `seed`. */
function shade(seed: number, i: number): number {
  const v = Math.sin(seed * 12.9898 + (i + 1) * 78.233) * 43758.5453;
  return v - Math.floor(v);
}

export interface VectorStripProps extends Omit<GroupProps, 'values'> {
  x?: number;
  y?: number;
  width: number;
  height: number;
  /** Same seed = same shading = same vector. Use a token id for its embedding. */
  seed: number;
  cells?: number;
  /** Exact cell strengths (0..1) instead of the seeded pattern, e.g. for toy numbers. */
  values?: readonly number[];
  /** Any CSS color; default is the accent (vectors are data, so they don't use part colors). */
  color?: string;
}

/** A vector: horizontal strip of shaded cells (each with class `strip-cell`). */
export function VectorStrip({
  x,
  y,
  width,
  height,
  seed,
  cells = 12,
  values,
  color = 'var(--tm-accent)',
  ...rest
}: VectorStripProps) {
  const shades = values ?? Array.from({ length: cells }, (_, i) => shade(seed, i));
  const w = width / shades.length;
  return (
    <g transform={place(x, y)} {...rest}>
      <rect width={width} height={height} fill="var(--tm-surface)" />
      {shades.map((s, i) => (
        <rect
          key={i}
          className="strip-cell"
          x={i * w}
          width={w}
          height={height}
          fill={color}
          fillOpacity={0.1 + 0.8 * s}
        />
      ))}
      <rect width={width} height={height} fill="none" stroke={color} strokeWidth={0.75} />
    </g>
  );
}

export interface NumberStripProps extends Omit<GroupProps, 'values'> {
  x?: number;
  y?: number;
  values: readonly number[];
  /** Value that gets the strongest shade; use the same one for strips that are compared. */
  max: number;
  /** One digit needs about 14 units, "7.9" needs 25. */
  cellWidth?: number;
  height?: number;
}

/** A vector whose numbers are readable, for toy examples. Each number has class `strip-number`. */
export function NumberStrip({
  x,
  y,
  values,
  max,
  cellWidth = 17,
  height = 20,
  ...rest
}: NumberStripProps) {
  return (
    <g transform={place(x, y)} {...rest}>
      <VectorStrip
        width={values.length * cellWidth}
        height={height}
        seed={0}
        // Kept pale, so the numbers stay readable in light and dark mode.
        values={values.map((v) => (Math.abs(v) / max) * 0.4)}
      />
      {values.map((v, i) => (
        <text
          key={i}
          className="strip-number"
          x={(i + 0.5) * cellWidth}
          y={height / 2 + 4}
          textAnchor="middle"
          fontFamily={MONO}
          fontSize={MIN_FONT}
          fontWeight={600}
          fill="var(--tm-text)"
        >
          {v}
        </text>
      ))}
    </g>
  );
}

// ---------------------------------------------------------------------------
// Attention grid
// ---------------------------------------------------------------------------

const N = PROMPT.length;

export interface AttentionGridProps extends Omit<GroupProps, 'values'> {
  x?: number;
  y?: number;
  /** Cell size; labels are 12 units, so 12 is the smallest size at which they fit. */
  cell?: number;
  /**
   * Weights 0..1, `values[row][column]`, row = the token looking. Rows may stop at the diagonal
   * (the rest counts as 0). Without values all cells get the same shade: "a score goes here".
   */
  values?: readonly (readonly number[])[];
}

/**
 * The prompt's 12 × 12 attention grid. (0, 0) is the corner of the cells; the token labels need
 * 33 units to the left and above. Classes to animate: `grid-cell` (all 144, row by row, so column =
 * index % 12), `grid-mask` (one hatched cover per row over its future cells, plus the staircase
 * line), `grid-row-label`, `grid-col-label`.
 */
export function AttentionGrid({ x, y, cell = 12, values, ...rest }: AttentionGridProps) {
  const label = {
    fontFamily: MONO,
    fontSize: MIN_FONT,
    fontWeight: 500,
    fill: 'var(--tm-text)',
  } as const;
  const stairs = PROMPT.map((_, i) => `H${(i + 1) * cell} V${(i + 1) * cell}`).join(' ');
  return (
    <g transform={place(x, y)} {...rest}>
      {PROMPT.map((_, row) =>
        PROMPT.map((_, col) => (
          <rect
            key={`${row}-${col}`}
            className="grid-cell"
            x={col * cell + 0.5}
            y={row * cell + 0.5}
            width={cell - 1}
            height={cell - 1}
            fill="var(--tm-accent)"
            fillOpacity={values ? 0.06 + 0.94 * (values[row]?.[col] ?? 0) : 0.4}
          />
        )),
      )}
      {PROMPT.slice(1).map((_, row) => (
        <g key={row} className="grid-mask">
          <rect
            x={(row + 1) * cell}
            y={row * cell}
            width={(N - 1 - row) * cell}
            height={cell}
            fill="var(--tm-surface)"
          />
          <path
            d={Array.from(
              { length: N - 1 - row },
              (_, i) => `M${(row + 1 + i) * cell} ${(row + 1) * cell} l${cell} ${-cell}`,
            ).join(' ')}
            stroke="var(--tm-muted)"
            strokeOpacity={0.45}
            strokeWidth={0.75}
          />
        </g>
      ))}
      <path
        className="grid-mask"
        d={`M0 0 ${stairs}`}
        fill="none"
        stroke="var(--tm-text)"
        strokeWidth={1.5}
      />
      {PROMPT.map(({ text }, i) => (
        <g key={i}>
          <text
            className="grid-row-label"
            x={-4}
            y={(i + 0.5) * cell + 4}
            textAnchor="end"
            {...label}
          >
            {text}
          </text>
          <text
            className="grid-col-label"
            transform={`translate(${(i + 0.5) * cell + 4} -4) rotate(-90)`}
            {...label}
          >
            {text}
          </text>
        </g>
      ))}
    </g>
  );
}

// ---------------------------------------------------------------------------
// Where the numbers come from
// ---------------------------------------------------------------------------

export const BADGE_W = 82;

/** Marks numbers as invented ("toy numbers", dashed) or as the running prompt ("real prompt"). */
export function DataBadge({
  kind,
  x,
  y,
  ...rest
}: GroupProps & { kind: 'toy' | 'real'; x?: number; y?: number }) {
  const real = kind === 'real';
  return (
    <g transform={place(x, y)} {...rest}>
      <rect
        width={BADGE_W}
        height={16}
        rx={8}
        fill={real ? 'var(--tm-text)' : 'none'}
        stroke="var(--tm-text)"
        strokeDasharray={real ? undefined : '3 2'}
      />
      <text
        x={BADGE_W / 2}
        y={12}
        textAnchor="middle"
        fontSize={MIN_FONT}
        fontWeight={600}
        fill={real ? 'var(--tm-surface)' : 'var(--tm-text)'}
      >
        {real ? 'real prompt' : 'toy numbers'}
      </text>
    </g>
  );
}

// ---------------------------------------------------------------------------
// Model parts
// ---------------------------------------------------------------------------

export type PartId = 'embedding' | 'attention' | 'mlp';

export interface Part {
  label: string;
  /** Mid-tone: readable as a stroke on light and dark surfaces. Never used for text. */
  color: string;
}

/**
 * Fixed look per part, for the whole lesson. Besides its color, each part has its own outline
 * and glyph: embedding = square corners + table rows, attention = round ends + linked dots,
 * MLP = cut corners + a shape that widens and narrows. The output matrix counts as 'embedding'.
 */
export const PARTS: Readonly<Record<PartId, Part>> = {
  embedding: { label: 'Embedding', color: '#12958a' },
  attention: { label: 'Attention', color: '#e8700c' },
  mlp: { label: 'MLP', color: '#d6438a' },
};

/** Part symbol in a 16 × 16 box. */
export function PartGlyph({
  part,
  x,
  y,
  ...rest
}: GroupProps & { part: PartId; x?: number; y?: number }) {
  const { color } = PARTS[part];
  const shapes: Record<PartId, ReactNode> = {
    embedding: [1, 6.25, 11.5].map((top, i) => (
      <rect key={i} x={1} y={top} width={14} height={3.5} fillOpacity={i === 1 ? 1 : 0.4} />
    )),
    attention: (
      <>
        <path d="M2.5 11 Q8 -2 13.5 11 M8 11 Q10.75 5 13.5 11" fill="none" strokeWidth={1.5} />
        {[2.5, 8, 13.5].map((cx) => (
          <circle key={cx} cx={cx} cy={12} r={2.25} stroke="none" />
        ))}
      </>
    ),
    mlp: (
      <path d="M1 5.5 L8 1 L15 5.5 V10.5 L8 15 L1 10.5 Z" fillOpacity={0.45} strokeWidth={1.5} />
    ),
  };
  return (
    <g
      transform={place(x, y)}
      fill={color}
      stroke={part === 'embedding' ? 'none' : color}
      aria-hidden="true"
      {...rest}
    >
      {shapes[part]}
    </g>
  );
}

/** Outline of a part's box: square, round-ended or cut corners. */
function partPath(part: PartId, w: number, h: number): string {
  if (part === 'embedding') return `M0 0 H${w} V${h} H0 Z`;
  const r = Math.min(part === 'attention' ? 12 : 8, h / 2);
  const corner = (x: number, y: number, cx: number, cy: number) =>
    part === 'attention' ? `Q${cx} ${cy} ${x} ${y}` : `L${x} ${y}`;
  return [
    `M${r} 0 H${w - r}`,
    corner(w, r, w, 0),
    `V${h - r}`,
    corner(w - r, h, w, h),
    `H${r}`,
    corner(0, h - r, 0, h),
    `V${r}`,
    corner(r, 0, 0, 0),
    'Z',
  ].join(' ');
}

export interface PartBoxProps extends GroupProps {
  part: PartId;
  x?: number;
  y?: number;
  width: number;
  height: number;
  /** Defaults to the part's name; `null` draws the box and glyph only. */
  label?: string | null;
}

/** A model part as a labelled box. Opaque, so things can pass behind it. */
export function PartBox({ part, x, y, width, height, label, ...rest }: PartBoxProps) {
  const { color, label: name } = PARTS[part];
  const text = label === undefined ? name : label;
  const d = partPath(part, width, height);
  return (
    <g transform={place(x, y)} data-part={part} {...rest}>
      <path d={d} fill="var(--tm-surface)" />
      <path d={d} fill={color} fillOpacity={0.16} stroke={color} strokeWidth={1.5} />
      <PartGlyph part={part} x={text === null ? width / 2 - 8 : 7} y={height / 2 - 8} />
      {text !== null && (
        <text x={28} y={height / 2 + 4} fontSize={MIN_FONT} fontWeight={600} fill="var(--tm-text)">
          {text}
        </text>
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------
// The block: diagram and code
// ---------------------------------------------------------------------------

/** The two halves of a block, in order. */
export type HalfId = 'attention' | 'mlp';

const half = (left: number) => ({
  /** The part's box. */
  box: { x: left, y: 6, width: 98, height: 30 },
  /** Where the copy of the vector leaves the stream and goes up (through the norm). */
  up: left + 12,
  /** Where the output comes down; the plus sign sits here on the stream. */
  down: left + 86,
});

/** Geometry of <BlockDiagram>, in its own units, for placing things on top of it. */
export const BLOCK = {
  width: 320,
  /** Middle of the residual stream. */
  streamY: 104,
  attention: half(42),
  mlp: half(182),
  strip: { width: 36, height: 16 },
  /** Left edges of the vector before, between and after the two halves. */
  stripX: [6, 141, 281],
  norm: { width: 40, height: 17, y: 58 },
} as const;

/** What each half adds, and the vector before, between and after: x + diff = next x, cell by cell. */
const X0 = [0.9, 0.15, 0.5, 0.1, 0.65, 0.25];
export const BLOCK_DIFFS: Readonly<Record<HalfId, readonly number[]>> = {
  attention: [0, 0.7, 0, 0, 0, 0.5],
  mlp: [0, 0, 0, 0.8, 0.25, 0],
};
const X1 = X0.map((v, i) => v + (BLOCK_DIFFS.attention[i] ?? 0));
export const BLOCK_VECTORS: readonly (readonly number[])[] = [
  X0,
  X1,
  X1.map((v, i) => v + (BLOCK_DIFFS.mlp[i] ?? 0)),
];

export interface BlockDiagramProps extends GroupProps {
  x?: number;
  y?: number;
  /** Box labels, e.g. `{ mlp: 'Experts' }`; `null` leaves a box empty except for its glyph. */
  labels?: Partial<Record<HalfId, string | null>>;
  /** Drawn between the lines and the boxes, so it can disappear behind a box. */
  children?: ReactNode;
}

/**
 * One block as a picture of `x = x + attn(norm(x))`, `x = x + mlp(norm(x))`: the residual stream
 * runs across the full 320 units, each half branches off, goes through its norm and its box, and is
 * added back. 320 × 112 units; everything is visible until you hide it. Classes to animate:
 * `block-stream` (a DRAWN_LINE), `block-x-0|1|2` (the vector before, between, after), and per half
 * (`attention` or `mlp`) `block-<half>` (the box; GSAP x/y start at 0), `block-up-<half>`,
 * `block-down-<half>` (lines with arrowheads), `block-norm-<half>`, `block-plus-<half>`.
 * To swap a box's content, fade `block-<half>` and draw at `BLOCK[<half>].box`.
 */
export function BlockDiagram({ x, y, labels, children, ...rest }: BlockDiagramProps) {
  const line = { fill: 'none', stroke: 'var(--tm-text)', strokeWidth: 1.75 } as const;
  const { streamY, norm, strip } = BLOCK;
  const halves: readonly HalfId[] = ['attention', 'mlp'];
  return (
    <g transform={place(x, y)} {...rest}>
      <path
        className="block-stream"
        d={`M0 ${streamY} H${BLOCK.width}`}
        {...DRAWN_LINE}
        stroke="var(--tm-accent)"
        strokeWidth={6}
      />
      {BLOCK_VECTORS.map((values, i) => (
        <g key={i} className={`block-x-${i}`}>
          <VectorStrip
            x={BLOCK.stripX[i] ?? 0}
            y={streamY - strip.height / 2}
            {...strip}
            seed={0}
            values={values}
          />
        </g>
      ))}
      {halves.map((id) => {
        const { box, up, down } = BLOCK[id];
        const bottom = box.y + box.height;
        return (
          <g key={id}>
            <g className={`block-up-${id}`}>
              <circle cx={up} cy={streamY} r={3.5} fill="var(--tm-text)" />
              <path d={`M${up} ${streamY} V${bottom + 6}`} {...line} />
              <path
                d={`M${up - 4} ${bottom + 8} L${up} ${bottom + 1} l4 7 Z`}
                fill="var(--tm-text)"
              />
            </g>
            <g className={`block-down-${id}`}>
              <path d={`M${down} ${bottom} V${streamY - 14}`} {...line} />
              <path d={`M${down - 4} ${streamY - 16} l4 7 l4 -7 Z`} fill="var(--tm-text)" />
            </g>
            <g className={`block-plus-${id}`}>
              <circle cx={down} cy={streamY} r={8} fill="var(--tm-surface)" />
              <circle cx={down} cy={streamY} r={8} {...line} />
              <path d={`M${down - 4.5} ${streamY} h9 m-4.5 -4.5 v9`} {...line} strokeWidth={2} />
            </g>
          </g>
        );
      })}
      {children}
      {halves.map((id) => {
        const { box, up } = BLOCK[id];
        return (
          <g key={id}>
            <g className={`block-${id}`}>
              <PartBox
                part={id}
                {...box}
                {...(labels?.[id] === undefined ? {} : { label: labels[id] })}
              />
            </g>
            <g className={`block-norm-${id}`}>
              <rect
                x={up - norm.width / 2}
                y={norm.y}
                width={norm.width}
                height={norm.height}
                fill="var(--tm-surface)"
                stroke="var(--tm-text)"
                strokeWidth={1.25}
              />
              <text
                x={up}
                y={norm.y + 12.5}
                textAnchor="middle"
                fontFamily={MONO}
                fontSize={MIN_FONT}
                fontWeight={600}
                fill="var(--tm-text)"
              >
                norm
              </text>
            </g>
          </g>
        );
      })}
    </g>
  );
}

/** Text size, character advance and line distance of <BlockCode>. */
export const BLOCK_CODE = { font: 14, char: 14 * 0.602, line: 18 } as const;

/**
 * The same block as two lines of code; (0, 0) is the start of the first baseline, 178 units wide.
 * Each line is a group `block-code-attention|mlp`. To show it without norms first, hide `code-norm`
 * and set `code-arg` (the inner `x)`) to `x: -6 * BLOCK_CODE.char`; tween that back to 0 before
 * `code-norm` appears.
 */
export function BlockCode({ x, y, ...rest }: GroupProps & { x?: number; y?: number }) {
  const { font, char, line } = BLOCK_CODE;
  const code = {
    fontFamily: MONO,
    fontSize: font,
    fontWeight: 500,
    fill: 'var(--tm-text)',
  } as const;
  const lines: readonly { id: HalfId; fn: string }[] = [
    { id: 'attention', fn: 'attn(' },
    { id: 'mlp', fn: 'mlp(' },
  ];
  return (
    <g transform={place(x, y)} {...rest}>
      {lines.map(({ id, fn }, i) => {
        const inner = (8 + fn.length) * char;
        return (
          <g key={id} transform={`translate(0 ${i * line})`}>
            <g className={`block-code-${id}`} {...code}>
              <text>x = x +</text>
              <text x={8 * char} fontWeight={700}>
                {fn}
              </text>
              <rect
                x={8 * char}
                y={2.5}
                width={(fn.length - 1) * char}
                height={2}
                fill={PARTS[id].color}
              />
              <text className="code-norm" x={inner}>
                norm{i + 1}(
              </text>
              <text className="code-arg" x={inner + 6 * char}>
                x)
              </text>
              <text className="code-norm" x={inner + 8 * char}>
                )
              </text>
            </g>
          </g>
        );
      })}
    </g>
  );
}

// ---------------------------------------------------------------------------
// Lines that draw themselves
// ---------------------------------------------------------------------------

/**
 * Spread on a <path>/<line>, then tween `strokeDashoffset` from 100 (hidden) to 0 (drawn).
 * The length is 100 rather than 1 because GSAP rounds px values to whole numbers: with 1, the
 * line would pop in halfway instead of drawing.
 */
export const DRAWN_LINE = { pathLength: 100, strokeDasharray: 100, fill: 'none' } as const;

// ---------------------------------------------------------------------------
// Narration cues
// ---------------------------------------------------------------------------

export interface Cues {
  /**
   * Time at which `phrase` is roughly spoken in a segment (from its position in the text,
   * allowing for pauses at punctuation), or the segment's start without a phrase. `offset` is
   * in seconds at the estimated pace.
   */
  at: (segmentId: string, phrase?: string, offset?: number) => number;
  /** A duration in seconds at the estimated pace, shortened if the real audio is faster. */
  dur: (segmentId: string, seconds: number) => number;
}

/** Rough speaking time of `text`, in characters: the voice pauses after sentences and commas. */
function spokenLength(text: string): number {
  const pauses = (marks: RegExp) => text.match(marks)?.length ?? 0;
  return text.length + 8 * pauses(/[.:;?!]"?(?=\s)/g) + 3 * pauses(/,"?(?=\s)/g);
}

/**
 * Cue helper for `useSceneTimeline`. Offsets and durations shrink along with segments whose
 * recorded audio is faster than the player's estimate, so a segment's tweens still finish in it.
 */
export function narrationCues(segments: readonly SegmentTiming[]): Cues {
  const find = (id: string) => {
    const seg = segments.find((s) => s.id === id);
    if (!seg) throw new Error(`Unknown narration segment "${id}"`);
    return seg;
  };
  const dur = (id: string, seconds: number) => {
    const seg = find(id);
    // Same pace as the player's estimate for segments without audio.
    const estimate = seg.text.trim().split(/\s+/).length / 2.6 + 0.4;
    return seconds * Math.min(1, seg.duration / estimate);
  };
  return {
    dur,
    at: (id, phrase, offset = 0) => {
      const seg = find(id);
      const i = phrase === undefined ? 0 : seg.text.indexOf(phrase);
      if (i < 0) console.warn(`Cue "${phrase}" is not in the text of segment "${id}"`);
      const spoken = spokenLength(seg.text.slice(0, Math.max(0, i))) / spokenLength(seg.text);
      return seg.start + spoken * seg.duration + dur(id, offset);
    },
  };
}
