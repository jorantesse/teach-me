// Shared pieces for this lesson's interactive scenes: controls (all native form elements, 44 px
// tall), a readout, and state that the narration demonstrates until the learner takes over.
// These are HTML, not SVG, so text keeps its size on a phone. Styles: ./interactive.css.
import { useId, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useNarration, useReducedMotion, useScene } from '@teach-me/player';
import { narrationCues } from './visuals';
import type { Cues } from './visuals';
import './interactive.css';

/**
 * Spread on any element to mark it as "the narration is talking about this" (tint and dashed
 * outline, so it can't be mistaken for keyboard focus).
 */
export const lit = (on: boolean) => ({ 'data-lit': on || undefined });

// ---------------------------------------------------------------------------
// Controls
// ---------------------------------------------------------------------------

export interface SegmentedOption<T extends string> {
  value: T;
  label: ReactNode;
  disabled?: boolean;
}

export interface SegmentedProps<T extends string> {
  /** Names the group; visible unless `hideLegend`. */
  legend: string;
  hideLegend?: boolean;
  options: readonly SegmentedOption<T>[];
  /** Null when nothing is chosen, e.g. because every option is disabled. */
  value: T | null;
  /** Also called when the current option is clicked again. */
  onChange: (value: T) => void;
  /** `grid`: separate buttons in two columns, for labels too long to share a row. */
  layout?: 'row' | 'grid';
  /** Below the options and read out with the group, e.g. why some of them are disabled. */
  note?: ReactNode;
  lit?: boolean;
}

/** One choice out of a few, as joined buttons. Radio inputs underneath: arrow keys switch. */
export function Segmented<T extends string>({
  legend,
  hideLegend = false,
  options,
  value,
  onChange,
  layout = 'row',
  note,
  lit: isLit = false,
}: SegmentedProps<T>) {
  const name = useId();
  const noteId = useId();
  return (
    <fieldset className="la-segmented" aria-describedby={note === undefined ? undefined : noteId}>
      <legend className={hideLegend ? 'tm-visually-hidden' : 'la-label'}>{legend}</legend>
      <div className="la-segments" data-layout={layout} {...lit(isLit)}>
        {options.map((o) => (
          <label key={o.value} className="la-segment">
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={o.value === value}
              disabled={o.disabled}
              onChange={() => onChange(o.value)}
              onClick={() => o.value === value && onChange(o.value)}
            />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
      {note !== undefined && (
        <p id={noteId} className="la-note la-segmented-note">
          {note}
        </p>
      )}
    </fieldset>
  );
}

export interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  /** Also called with the current value when the learner grabs the slider. */
  onChange: (value: number) => void;
  /** The value as shown, and as read out by a screen reader. */
  format?: (value: number) => string;
  lit?: boolean;
}

export function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  format = String,
  lit: isLit = false,
}: SliderProps) {
  const id = useId();
  return (
    <div className="la-slider" {...lit(isLit)}>
      <label className="la-label" htmlFor={id}>
        {label}
      </label>
      <output className="la-value" htmlFor={id} aria-live="off">
        {format(value)}
      </output>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={format(value)}
        onPointerDown={() => onChange(value)}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}

export interface SwitchProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Short text behind the label, e.g. what the switch does right now. */
  children?: ReactNode;
  lit?: boolean;
}

export function Switch({ label, checked, onChange, children, lit: isLit = false }: SwitchProps) {
  const note = useId();
  return (
    <div className="la-switch" {...lit(isLit)}>
      <label>
        <input
          type="checkbox"
          role="switch"
          checked={checked}
          aria-describedby={children === undefined ? undefined : note}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span className="la-label">{label}</span>
      </label>
      {children !== undefined && (
        <span id={note} className="la-note">
          {children}
        </span>
      )}
    </div>
  );
}

/** The scene's main action. */
export function ActionButton({
  onClick,
  children,
  lit: isLit = false,
}: {
  onClick: () => void;
  children: ReactNode;
  lit?: boolean;
}) {
  return (
    <button type="button" className="la-action" onClick={onClick} {...lit(isLit)}>
      {children}
    </button>
  );
}

/** One result: name, big number, and optionally how it was calculated. */
export function Readout({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <p className="la-readout">
      <span className="la-label">{label}</span> <strong className="la-value">{value}</strong>
      {note !== undefined && <span className="la-note"> {note}</span>}
    </p>
  );
}

/**
 * Lays variants of a panel on top of each other and shows one, so switching never moves the rest
 * of the scene. Hidden variants can't be focused and aren't read out.
 */
export function Swap<T extends string>({
  show,
  children,
}: {
  show: T;
  children: Readonly<Record<T, ReactNode>>;
}) {
  return (
    <div className="la-swap">
      {(Object.entries(children) as [T, ReactNode][]).map(([key, node]) => (
        <div key={key} data-hidden={key !== show || undefined}>
          {node}
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Narration demonstrates, learner takes over
// ---------------------------------------------------------------------------

/** From `at` (seconds, see `narrationCues`) on: change the state, and/or light something up. */
export interface DemoStep<S, L extends string> {
  at: number;
  set?: Partial<S>;
  /** Stays lit until a later step names something else (or null). */
  lit?: L | null;
}

/**
 * State of an interactive scene. While the intro plays, `steps` operate the controls in time with
 * the narration (seeking works, too). The first `update` hands them to the learner for good: later
 * steps only light things up. `steps` must be a function defined outside the component, in time
 * order. With reduced motion, use one step per change instead of a ramp.
 */
export function useGuidedState<S extends object, L extends string>(
  initial: S,
  steps: (cues: Cues, options: { reducedMotion: boolean }) => readonly DemoStep<S, L>[],
) {
  const { segments, duration } = useScene();
  const { time } = useNarration();
  const reducedMotion = useReducedMotion();
  const demo = useMemo(
    () => steps(narrationCues(segments), { reducedMotion }),
    [steps, segments, reducedMotion],
  );
  const [own, setOwn] = useState<S | null>(null);

  let shown = initial;
  let target: L | null = null;
  for (const step of demo) {
    if (step.at > time) break;
    if (step.set) shown = { ...shown, ...step.set };
    if (step.lit !== undefined) target = step.lit;
  }
  return {
    state: own ?? shown,
    /** What the narration is talking about; null once it has finished. */
    lit: time < duration ? target : null,
    update: (change: Partial<S>) => setOwn((prev) => ({ ...(prev ?? shown), ...change })),
  };
}
