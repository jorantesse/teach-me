// Shared visual language for the llm-architecture lesson: token chips, vector strips,
// model parts (embedding / attention / MLP), and narration cues for timelines.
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
   * Time at which `phrase` is roughly spoken in a segment (from its position in the text), or
   * the segment's start without a phrase. `offset` is in seconds at the estimated pace.
   */
  at: (segmentId: string, phrase?: string, offset?: number) => number;
  /** A duration in seconds at the estimated pace, shortened if the real audio is faster. */
  dur: (segmentId: string, seconds: number) => number;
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
      return seg.start + (Math.max(0, i) / seg.text.length) * seg.duration + dur(id, offset);
    },
  };
}
