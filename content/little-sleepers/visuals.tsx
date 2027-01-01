// Shared visual language for little-sleepers. Every picture is a night scene with its own fixed
// palette on a full-bleed backdrop, so it looks the same in the player's light and dark theme.
// Anything that fades in is wrapped in <Fade className="…">, which starts hidden and has no
// transform of its own, so GSAP can animate it without touching the layout inside.
import type { ReactNode, Ref, SVGProps } from 'react';
import type { gsap } from 'gsap';
import type { SegmentTiming } from '@teach-me/player';

export const C = {
  bg: '#1d2445',
  panel: '#2b3463',
  line: '#56619c',
  deep: '#141a36',
  cream: '#f7efdc',
  soft: '#ccd2f0',
  sand: '#f2bf6b',
  moon: '#b3bcff',
  coral: '#ffa592',
  mint: '#a5e3c5',
  day: '#8fbcec',
} as const;

// ---------------------------------------------------------------------------
// Timeline helpers
// ---------------------------------------------------------------------------

type Timeline = gsap.core.Timeline;

/** Text length in characters, with pauses at punctuation (weights fitted to this lesson's audio). */
const spokenLength = (text: string) =>
  text.length + 12 * (text.match(/[.?!]/g)?.length ?? 0) + 8 * (text.match(/[,:]/g)?.length ?? 0);

/**
 * Time at which `phrase` is spoken in segment `id`, estimated from its position in the text.
 * Without a phrase: the start of the segment.
 */
export function cues(segments: readonly SegmentTiming[]) {
  return (id: string, phrase?: string, offset = 0) => {
    const seg = segments.find((s) => s.id === id);
    if (!seg) throw new Error(`Unknown narration segment "${id}"`);
    const i = phrase === undefined ? 0 : seg.text.indexOf(phrase);
    if (i < 0) throw new Error(`Cue "${phrase}" is not in segment "${id}"`);
    const spoken = spokenLength(seg.text.slice(0, i)) / spokenLength(seg.text.slice(0, -1));
    return seg.start + spoken * seg.duration + offset;
  };
}

export const show = (tl: Timeline, target: string, at: number, duration = 0.5) =>
  tl.to(target, { opacity: 1, duration }, at);

export const hide = (tl: Timeline, target: string, at: number, duration = 0.35) =>
  tl.to(target, { opacity: 0, duration }, at);

/** Cross-fades from one full-stage panel to the next. */
export const swap = (tl: Timeline, from: string, to: string, at: number) => {
  hide(tl, from, at);
  show(tl, to, at + 0.3);
};

// ---------------------------------------------------------------------------
// Building blocks
// ---------------------------------------------------------------------------

/** Full-bleed night backdrop. `label` describes the whole scene for screen readers. */
export function NightStage({
  ref,
  label,
  children,
}: {
  ref: Ref<SVGSVGElement>;
  label: string;
  children: ReactNode;
}) {
  return (
    <svg ref={ref} viewBox="0 0 320 180" role="img" aria-label={label}>
      <rect width={320} height={180} fill={C.bg} />
      <g fill={C.moon} opacity={0.35} aria-hidden="true">
        {STARS.map(([x, y, r]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />
        ))}
      </g>
      {children}
    </svg>
  );
}

const STARS = [
  [9, 12, 0.9],
  [44, 7, 0.6],
  [101, 9, 0.8],
  [152, 5, 0.6],
  [204, 8, 0.9],
  [263, 6, 0.7],
  [311, 14, 0.9],
  [6, 88, 0.7],
  [314, 96, 0.7],
  [8, 150, 0.8],
  [312, 164, 0.8],
] as const;

/** Starts invisible; fade it in from the timeline by class name. */
export function Fade({
  className,
  from = 0,
  children,
}: {
  className: string;
  /** Opacity before it fades in. */
  from?: number;
  children: ReactNode;
}) {
  return (
    <g className={className} opacity={from}>
      {children}
    </g>
  );
}

/** Text at the smallest size that stays readable on a phone (12 of 320 units), or larger. */
export function T({
  children,
  size = 12,
  fill = C.cream,
  anchor = 'middle',
  ...rest
}: {
  children: ReactNode;
  size?: number;
  anchor?: 'start' | 'middle' | 'end';
} & SVGProps<SVGTextElement>) {
  return (
    <text fontSize={size} fill={fill} textAnchor={anchor} {...rest}>
      {children}
    </text>
  );
}

/** Speech bubble centred on (x, y) with its tail pointing down. */
export function Bubble({
  x,
  y,
  w,
  text,
  tail = 0,
}: {
  x: number;
  y: number;
  w: number;
  text: string;
  /** Horizontal offset of the tail. */
  tail?: number;
}) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M${tail - 5} 9 L${tail} 18 L${tail + 5} 9 Z`} fill={C.cream} />
      <rect x={-w / 2} y={-11} width={w} height={22} rx={9} fill={C.cream} />
      <T y={4.3} fill={C.deep} fontWeight={600}>
        {text}
      </T>
    </g>
  );
}

export function Card({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return (
    <rect x={x} y={y} width={w} height={h} rx={8} fill={C.panel} stroke={C.line} strokeWidth={1} />
  );
}

export function Moon({
  x,
  y,
  r,
  fill = C.cream,
}: {
  x: number;
  y: number;
  r: number;
  fill?: string;
}) {
  // Crescent: outer arc the long way round, inner arc back.
  return (
    <path
      transform={`translate(${x} ${y}) rotate(-25)`}
      d={`M0 ${-r} A${r} ${r} 0 1 0 0 ${r} A${r * 1.25} ${r * 1.25} 0 0 1 0 ${-r} Z`}
      fill={fill}
    />
  );
}

export function Check({ x, y, fill = C.mint }: { x: number; y: number; fill?: string }) {
  return (
    <path
      d={`M${x} ${y} l4 4 l7 -9`}
      fill="none"
      stroke={fill}
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

// ---------------------------------------------------------------------------
// Bears
// ---------------------------------------------------------------------------

export type Mood = 'happy' | 'asleep' | 'awake' | 'wild' | 'crying' | 'worn' | 'grumpy';
export type Who = 'pip' | 'juniper' | 'moss' | 'grownup';

const FUR: Record<Who, { fur: string; light: string }> = {
  pip: { fur: '#e3b27a', light: '#f8e2c2' },
  juniper: { fur: '#c98a50', light: '#f0d0a6' },
  moss: { fur: '#a8714a', light: '#e6c29c' },
  grownup: { fur: '#8a6250', light: '#dcbda6' },
};
const INK = '#2a1c18';

function Face({ mood, light }: { mood: Mood; light: string }) {
  const stroke = { stroke: INK, strokeWidth: 1.8, fill: 'none', strokeLinecap: 'round' } as const;
  const shut = mood === 'asleep' || mood === 'crying';
  return (
    <>
      <ellipse cx={0} cy={8} rx={9} ry={7} fill={light} />
      <ellipse cx={0} cy={4.5} rx={2.8} ry={2} fill={INK} />
      {shut && <path d="M-11 -3 q3.5 3.5 7 0 M4 -3 q3.5 3.5 7 0" {...stroke} />}
      {mood === 'wild' && (
        <>
          <circle cx={-7.5} cy={-4} r={4.6} fill="#fff" />
          <circle cx={7.5} cy={-4} r={4.6} fill="#fff" />
          <circle cx={-6.3} cy={-4.6} r={1.8} fill={INK} />
          <circle cx={8.9} cy={-3.2} r={1.8} fill={INK} />
        </>
      )}
      {!shut && mood !== 'wild' && (
        <>
          <circle cx={-7.5} cy={-3} r={2.2} fill={INK} />
          <circle cx={7.5} cy={-3} r={2.2} fill={INK} />
        </>
      )}
      {mood === 'worn' && (
        <path d="M-11 -6 h7 M4 -6 h7 M-10 1 q2.5 1.8 5 0 M5 1 q2.5 1.8 5 0" {...stroke} />
      )}
      {mood === 'grumpy' && <path d="M-11 -8 l7 2.5 M11 -8 l-7 2.5" {...stroke} />}
      {(mood === 'happy' || mood === 'asleep') && <path d="M-3.5 9.5 q3.5 3 7 0" {...stroke} />}
      {(mood === 'awake' || mood === 'worn') && <path d="M-3 10.5 h6" {...stroke} />}
      {mood === 'grumpy' && <path d="M-3.5 12 q3.5 -3.5 7 0" {...stroke} />}
      {mood === 'wild' && <path d="M-5 8.5 q5 8 10 0 Z" fill={INK} />}
      {mood === 'crying' && (
        <>
          <ellipse cx={0} cy={11} rx={3.6} ry={3.4} fill={INK} />
          <path d="M-9 1 q-3 5 0 6 q3 -1 0 -6 M9 1 q-3 5 0 6 q3 -1 0 -6" fill={C.day} />
        </>
      )}
    </>
  );
}

/** A bear's head, about 44 units across at scale 1, centred on (x, y). */
export function Bear({
  who,
  mood,
  x,
  y,
  s = 1,
  rotate = 0,
}: {
  who: Who;
  mood: Mood;
  x: number;
  y: number;
  s?: number;
  rotate?: number;
}) {
  const { fur, light } = FUR[who];
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${s})`}>
      {[-15, 15].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy={-14} r={7} fill={fur} />
          <circle cx={cx} cy={-14} r={3.6} fill={light} />
        </g>
      ))}
      <ellipse cx={0} cy={0} rx={21} ry={19} fill={fur} />
      {who === 'pip' && (
        <path d="M-3 -18 q1 -7 4 -7 q-2 4 2 6" fill={fur} stroke={fur} strokeWidth={2} />
      )}
      {who === 'juniper' && (
        <g fill={C.mint}>
          <ellipse cx={9} cy={-20} rx={5} ry={2.4} transform="rotate(-30 9 -20)" />
          <ellipse cx={17} cy={-21} rx={5} ry={2.4} transform="rotate(25 17 -21)" />
        </g>
      )}
      {who === 'moss' && (
        <path d="M-9 -17 l2 -9 l4.5 5 l3.5 -7 l3.5 7 l4.5 -5 l2 9 Z" fill={C.sand} />
      )}
      <Face mood={mood} light={light} />
    </g>
  );
}

export const furOf = (who: Who) => FUR[who].fur;

// ---------------------------------------------------------------------------
// Jar of sleep pressure
// ---------------------------------------------------------------------------

const JAR_H = 82;

/** GSAP attributes for the sand rect (`sandClass`) at a fill level of 0..1. */
export const sandLevel = (level: number) => ({
  attr: { y: JAR_H - level * JAR_H, height: level * JAR_H },
});

/** Jar with its top-left corner at (x, y), 52 wide and 88 tall. */
export function Jar({
  x,
  y,
  sandClass,
  level = 0,
}: {
  x: number;
  y: number;
  sandClass: string;
  level?: number;
}) {
  const inside = 'M4 8 Q4 0 10 0 H42 Q48 0 48 8 V74 Q48 82 40 82 H12 Q4 82 4 74 Z';
  const clip = `ls-jar-${sandClass}`;
  return (
    <g transform={`translate(${x} ${y})`}>
      <clipPath id={clip}>
        <path d={inside} />
      </clipPath>
      <path d={inside} fill={C.deep} />
      <g clipPath={`url(#${clip})`}>
        <rect
          className={sandClass}
          x={0}
          y={JAR_H - level * JAR_H}
          width={52}
          height={level * JAR_H}
          fill={C.sand}
        />
      </g>
      <path d={inside} fill="none" stroke={C.soft} strokeWidth={2} />
      <path d="M7 -3 H45" stroke={C.soft} strokeWidth={3} strokeLinecap="round" />
    </g>
  );
}

// ---------------------------------------------------------------------------
// Sleep waves
// ---------------------------------------------------------------------------

export interface WaveSpec {
  x: number;
  /** Surface level. */
  y: number;
  width: number;
  depth: number;
  cycles: number;
}

/** A night of sleep cycles, deepest at the start of the night. Schematic. */
export function wavePath({ x, y, width, depth, cycles }: WaveSpec): string {
  const steps = cycles * 24;
  let d = '';
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const dip = depth * (1 - 0.5 * t) * ((1 - Math.cos(2 * Math.PI * cycles * t)) / 2);
    d += `${i === 0 ? 'M' : 'L'}${(x + t * width).toFixed(1)} ${(y + dip).toFixed(1)}`;
  }
  return d;
}

/** Where the sleeper comes back to the surface between cycles. */
export const surfacings = ({ x, width, cycles }: WaveSpec) =>
  Array.from({ length: cycles - 1 }, (_, i) => x + ((i + 1) / cycles) * width);

/** Line that can be drawn on by animating strokeDashoffset from 1 to 0. */
export function DrawnLine({
  className,
  d,
  stroke,
  width = 2.5,
}: {
  className: string;
  d: string;
  stroke: string;
  width?: number;
}) {
  return (
    <path
      className={className}
      d={d}
      pathLength={1}
      strokeDasharray={1}
      strokeDashoffset={1}
      fill="none"
      stroke={stroke}
      strokeWidth={width}
      strokeLinejoin="round"
    />
  );
}

export const draw = (tl: Timeline, target: string, at: number, duration: number) =>
  tl.to(target, { strokeDashoffset: 0, duration, ease: 'none' }, at);

// ---------------------------------------------------------------------------
// Small objects
// ---------------------------------------------------------------------------

/** Pajama top, about 44 wide, centred on (x, y). */
export function Pajamas({
  x,
  y,
  s = 1,
  pattern,
  fill,
}: {
  x: number;
  y: number;
  s?: number;
  pattern: 'stars' | 'stripes';
  fill: string;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path
        d="M-10 -18 L-22 -9 L-17 0 L-12 -3 V19 H12 V-3 L17 0 L22 -9 L10 -18 Q0 -10 -10 -18 Z"
        fill={fill}
        strokeLinejoin="round"
      />
      {pattern === 'stripes' ? (
        <path d="M-12 1 H12 M-12 7 H12 M-12 13 H12" stroke={C.deep} strokeWidth={2} />
      ) : (
        <g fill={C.deep}>
          {[
            [-5, 0],
            [5, 5],
            [-4, 12],
          ].map(([cx, cy]) => (
            <path
              key={cy}
              transform={`translate(${cx} ${cy})`}
              d="M0 -3.5 L1 -1 L3.5 0 L1 1 L0 3.5 L-1 1 L-3.5 0 L-1 -1 Z"
            />
          ))}
        </g>
      )}
    </g>
  );
}

export function Book({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 -10 Q-9 -16 -20 -12 V11 Q-9 7 0 13 Z" fill={C.cream} />
      <path d="M0 -10 Q9 -16 20 -12 V11 Q9 7 0 13 Z" fill={C.soft} />
      <path
        d="M-16 -5 Q-9 -8 -4 -4 M-16 1 Q-9 -2 -4 2 M16 -5 Q9 -8 4 -4 M16 1 Q9 -2 4 2"
        stroke={C.line}
        strokeWidth={1.5}
        fill="none"
      />
    </g>
  );
}

export function Sock({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path
        d="M-6 -12 H5 V2 Q12 4 13 9 Q13 13 8 13 H-1 Q-6 12 -6 6 Z"
        fill={C.coral}
        strokeLinejoin="round"
      />
      <path d="M-6 -8 H5" stroke={C.cream} strokeWidth={3} />
    </g>
  );
}

/** Older child's bed seen from the side; the head goes at about (x + 26, y - 14). */
export function Bed({ x, y, blanket }: { x: number; y: number; blanket: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-4} y={-36} width={6} height={62} rx={3} fill={C.line} />
      <rect x={126} y={-16} width={6} height={42} rx={3} fill={C.line} />
      <rect x={0} y={4} width={128} height={13} fill={C.soft} />
      <rect x={3} y={-8} width={42} height={14} rx={6} fill={C.cream} />
      <path d="M42 17 V-6 Q46 -16 64 -14 L118 -8 Q127 -6 127 4 V17 Z" fill={blanket} />
    </g>
  );
}
