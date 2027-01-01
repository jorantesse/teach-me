// Scene 7 — will-it-fit (interactive): pick a model, a precision and a context length, and see
// weights, KV cache and runtime stack up against a 32 GiB line. The intro operates the controls
// until the learner touches one; from then on the longest context they made fit is remembered.
import { useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { useNarration } from '@teach-me/player';
import { Readout, Segmented, Swap, lit, useGuidedState } from '../interactive';
import type { DemoStep } from '../interactive';
import { BADGE_W, DataBadge } from '../visuals';
import type { Cues } from '../visuals';
import {
  BANDWIDTH,
  BUDGET,
  CONTEXTS,
  DEEPSEEK,
  MODELS,
  PRECISIONS,
  RUNTIME,
  TOY,
  estimate,
  findModel,
  load,
} from './will-it-fit-model';
import type { Context, Estimate, Load, Model, ModelId, Precision } from './will-it-fit-model';
import './will-it-fit.css';

interface Settings {
  model: ModelId | typeof DEEPSEEK.id;
  precision: Precision;
  /** What the learner asked for; a model with a lower maximum gets its maximum. */
  context: Context;
}

const INITIAL: Settings = { model: 'Qwen3-8B', precision: 16, context: 8 };

/** Things the narration can point at. */
type Target =
  | 'model'
  | 'precision'
  | 'context'
  | 'tank'
  | 'weights'
  | 'cache'
  | 'speed'
  | 'integers'
  | 'scale'
  | 'restored';

function demo({ at }: Cues) {
  const steps: DemoStep<Settings, Target>[] = [
    { at: 0, lit: 'tank' },
    { at: at('memory-budget', 'the weights'), lit: 'weights' },
    { at: at('memory-budget', 'and the K V'), set: { context: 40 }, lit: 'cache' },

    { at: at('quantize'), lit: 'weights' },
    { at: at('quantize', 'Quantization'), lit: 'integers' },
    { at: at('quantize', 'plus a shared'), lit: 'scale' },
    { at: at('quantize', 'At four bits'), set: { precision: 4 }, lit: 'precision' },
    { at: at('quantize', 'you accept'), lit: 'restored' },
    { at: at('quantize', 'and the file'), lit: 'weights' },

    { at: at('speed-ceiling'), lit: 'speed' },
    { at: at('speed-ceiling', 'Each new token'), lit: 'weights' },
    { at: at('speed-ceiling', 'So divide'), lit: 'speed' },
    { at: at('speed-ceiling', 'Then add the cache'), lit: 'cache' },
    { at: at('speed-ceiling', "That's why"), lit: 'speed' },

    // Ends in an overflow: something for the learner to fix.
    { at: at('try-it'), set: { model: 'Qwen3-32B' }, lit: 'model' },
    { at: at('try-it', 'a precision'), set: { precision: 8 }, lit: 'precision' },
    { at: at('try-it', 'a context'), set: { context: 32 }, lit: 'context' },
    { at: at('try-it', 'watch'), lit: 'tank' },
    { at: at('try-it', 'longest context'), lit: 'context' },
  ];
  return steps;
}

// ---------------------------------------------------------------------------
// Numbers as text
// ---------------------------------------------------------------------------

const gib = (n: number) => `${n.toFixed(1)} GiB`;
/** At most one decimal: 16, 4.9. */
const short = (n: number) => String(Math.round(n * 10) / 10);

// ---------------------------------------------------------------------------
// Tank
// ---------------------------------------------------------------------------

type PartName = 'weights' | 'cache' | 'runtime';

/** Change since the previous setup, in GiB. */
type Changes = Partial<Record<PartName, number>>;

function changes(now: Load, before: Load | null): Changes {
  if (!before) return {};
  const result: Changes = {};
  for (const part of ['weights', 'cache'] as const) {
    const by = now[part] - before[part];
    if (Math.abs(by) >= 0.05) result[part] = by;
  }
  return result;
}

/** The drawing ends here (GiB); every setup of the five models stays below. */
const TOP = 80;

const size = (g: number) => ({ '--g': g }) as CSSProperties;

interface TankProps {
  memory: Load;
  changed: Changes;
  /** Changes with every setup, so the flash restarts. */
  setup: string;
  isLit: boolean;
}

/** Drawn twice, clipped at the 32 GiB line: inside the tank, and wider and hatched above it. */
function Tank({ memory, changed, setup, isLit }: TankProps) {
  const parts: [PartName, number, string][] = [
    ['runtime', RUNTIME, ''],
    // Runs out of the picture for the bonus model, with its label still inside.
    ['weights', Math.min(memory.weights, TOP + 4), 'weights'],
    ['cache', memory.cache, 'cache'],
  ];
  const stack = (
    <div className="wf-stack">
      {parts.map(([part, amount, label]) => (
        <div key={part} className="wf-part" data-part={part} style={size(amount)}>
          {changed[part] !== undefined && <span key={setup} className="wf-flash" />}
          {label && <b>{label}</b>}
        </div>
      ))}
    </div>
  );
  return (
    <div className="wf-tank" aria-hidden="true" {...lit(isLit)}>
      <div className="wf-inside">{stack}</div>
      <div className="wf-spill">{stack}</div>
      <div className="wf-line">{BUDGET} GiB</div>
      {memory.free < 0 && (
        <div className="wf-over" style={size(Math.min(memory.total, TOP - 6))}>
          {(-memory.free).toFixed(1)} over
        </div>
      )}
    </div>
  );
}

function PartRow({
  part,
  label,
  value,
  note,
  change,
  isLit = false,
}: {
  part: PartName;
  label: string;
  value: string;
  note?: string;
  change?: number | undefined;
  isLit?: boolean;
}) {
  return (
    <li className="wf-row" {...lit(isLit)}>
      <span className="wf-swatch" data-part={part} aria-hidden="true" />
      <Readout label={label} value={value} {...(note ? { note } : {})} />
      {change !== undefined && (
        <span className="wf-change">
          <span aria-hidden="true">{change > 0 ? '▲' : '▼'} </span>
          <span className="tm-visually-hidden">{change > 0 ? 'up by' : 'down by'} </span>
          {Math.abs(change).toFixed(1)}
        </span>
      )}
    </li>
  );
}

function Status({ memory, won, live }: { memory: Load; won: boolean; live: boolean }) {
  const { total, free } = memory;
  const over = free < 0;
  return (
    <output
      className="wf-status"
      data-over={over || undefined}
      data-won={won || undefined}
      // Quiet while the narration operates the controls.
      aria-live={live ? 'polite' : 'off'}
    >
      <strong>
        <span aria-hidden="true">{over ? '✕' : won ? '★' : '✓'} </span>
        {over ? 'CUDA out of memory' : won ? 'Found it: 256K fits' : 'Fits'}
      </strong>{' '}
      <span>
        {gib(total)}, {over ? `${(-free).toFixed(1)} short` : `${free.toFixed(1)} free`}
        {over && free > -1 && '. So close.'}
      </span>
    </output>
  );
}

// ---------------------------------------------------------------------------
// Below the tank: speed, or the toy example while the narration explains quantization
// ---------------------------------------------------------------------------

function Speed({ model, result, isLit }: { model: Model; result: Estimate; isLit: boolean }) {
  const sparse = model.active !== undefined;
  const share = sparse ? ` (${short(model.active ?? 0)}B of ${short(model.params)}B active)` : '';
  return (
    <div className="wf-speed" {...lit(isLit)}>
      <Readout
        label="Weights only"
        value={`${Math.round(result.speed)} tokens/s`}
        note={`${Math.round(BANDWIDTH).toLocaleString('en-US')} GiB/s ÷ ${result.read.toPrecision(3)} GiB${share}`}
      />
      <Readout
        label="Weights + one KV read"
        value={`${Math.round(result.withCache)} tokens/s`}
        note={`Same bandwidth ÷ (${result.read.toPrecision(3)} + ${result.cache.toFixed(1)}) GiB`}
      />
      <p className="wf-caveat">
        {result.free < 0 && <strong>Hypothetical if it fit. </strong>}
        Single-user decode estimates. Compute, reuse and kernel overhead affect actual speed.
        {sparse && ' Expert traffic is approximated by active parameter share.'}
      </p>
      <details className="wf-aside">
        <summary>Same math, faster code: FlashAttention</summary>
        <p>
          Some speedups change the architecture. Others leave the math alone. FlashAttention
          computes the same full attention, but in small tiles that fit in the GPU’s fast on-chip
          memory, so the big score grid never has to be stored. Think cache-friendly loops, not a
          new algorithm.
        </p>
      </details>
    </div>
  );
}

function Toy({ target }: { target: Target | null }) {
  const row = (label: string, values: readonly string[], isLit = false) => (
    <tr {...lit(isLit)}>
      <th scope="row">{label}</th>
      {values.map((v, i) => (
        <td key={i}>{v}</td>
      ))}
    </tr>
  );
  const minus = (s: string) => s.replace('-', '−');
  return (
    <div className="wf-toy">
      <p>
        <span className="la-label">Four weights in 4 bits</span>
        <svg viewBox={`-1 -1 ${BADGE_W + 2} 18`} role="img" aria-label="toy numbers">
          <DataBadge kind="toy" />
        </svg>
      </p>
      <table>
        <tbody>
          {row(
            'weights',
            TOY.weights.map((w) => minus(w.toFixed(2))),
          )}
          <tr data-stored {...lit(target === 'scale')}>
            <th scope="row">÷ shared scale</th>
            <td colSpan={4}>{TOY.scale.toFixed(4)}</td>
          </tr>
          {row(
            '= integers',
            TOY.integers.map((n) => minus(String(n))),
            target === 'integers',
          )}
          {row(
            '× scale again',
            TOY.restored.map((w) => minus(w.toFixed(2))),
            target === 'restored',
          )}
        </tbody>
      </table>
    </div>
  );
}

// ---------------------------------------------------------------------------
// The hunt for the longest context
// ---------------------------------------------------------------------------

interface Best {
  context: Context;
  setup: string;
}

function Hunt({ best }: { best: Best | null }) {
  const reached = best?.context ?? 0;
  return (
    <div className="wf-hunt">
      <p>
        <span className="la-label">Longest context you made fit</span>{' '}
        <span className="la-note">{best ? best.setup : 'none yet'}</span>
      </p>
      <ol aria-hidden="true">
        {CONTEXTS.map((c) => (
          <li key={c} data-done={c <= reached || undefined}>
            {c <= reached && (c === 256 ? '★ ' : '✓ ')}
            {c}K
          </li>
        ))}
      </ol>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Scene
// ---------------------------------------------------------------------------

/** A setup with the context the model allows; null for the bonus model. */
function resolve({ model: id, precision, context }: Settings) {
  if (id === DEEPSEEK.id) return null;
  const model = findModel(id);
  const allowed = context > model.maxContext ? model.maxContext : context;
  return { model, precision, context: allowed, result: estimate(model, precision, allowed) };
}

/** Keeps the height of the speed readout while the bonus model hides it. */
const SOME_SETUP = {
  model: findModel('Qwen3-8B'),
  result: estimate(findModel('Qwen3-8B'), 16, 8),
};

const MODEL_OPTIONS = [
  ...MODELS.map((m) => ({
    value: m.id,
    label: modelLabel(
      m.id,
      `${short(m.params)}B${m.active === undefined ? '' : `, ${short(m.active)}B active`}`,
    ),
  })),
  { value: DEEPSEEK.id, label: modelLabel(DEEPSEEK.id, 'bonus', true) },
];

function modelLabel(name: string, detail: string, bonus = false): ReactNode {
  return (
    <span className="wf-model" data-bonus={bonus || undefined}>
      {name} <small>{detail}</small>
    </span>
  );
}

function contextNote(asked: Context, model: Model | undefined): string {
  if (!model) return 'Only its published file is known, so there is nothing to set.';
  const max = model.maxContext;
  if (asked > max) return `${asked}K cut to ${max}K, the published maximum of ${model.id}.`;
  return max < 256
    ? `Crossed out: above the published maximum of ${model.id}, ${max}K.`
    : `${model.id} is published for up to ${max}K.`;
}

export function WillItFitExplorer() {
  const { state, lit: target, update } = useGuidedState<Settings, Target>(INITIAL, demo);
  const { segmentId } = useNarration();
  const [best, setBest] = useState<Best | null>(null);
  const [touched, setTouched] = useState(false);

  const now = resolve(state);
  const memory = now?.result ?? load(DEEPSEEK.weights, 0);
  const setup = now ? `${now.model.id} ${now.precision} ${now.context}` : DEEPSEEK.id;

  // Remembers the setup before this one, to show what changed.
  const [last, setLast] = useState<{ setup: string; memory: Load; before: Load | null }>({
    setup,
    memory,
    before: null,
  });
  if (last.setup !== setup) {
    // Nothing to compare with the bonus model: its cache is unknown.
    const comparable = now !== null && last.setup !== DEEPSEEK.id;
    setLast({ setup, memory, before: comparable ? last.memory : null });
  }
  const changed = changes(memory, last.before);

  const change = (by: Partial<Settings>) => {
    update(by);
    setTouched(true);
    const next = resolve({ ...state, ...by });
    if (next && next.result.free >= 0 && next.context > (best?.context ?? 0)) {
      setBest({ context: next.context, setup: `${next.model.id}, ${next.precision}-bit` });
    }
  };

  return (
    <div className="wf">
      <div className="wf-layout">
        <div className="wf-controls">
          <Segmented
            legend="Model"
            layout="grid"
            options={MODEL_OPTIONS}
            value={state.model}
            onChange={(model) => change({ model })}
            lit={target === 'model'}
          />
          <Segmented
            legend="Precision"
            options={PRECISIONS.map((p) => ({
              value: String(p),
              label: `${p}-bit`,
              disabled: !now,
            }))}
            value={now && String(now.precision)}
            onChange={(v) => {
              const precision = PRECISIONS.find((p) => String(p) === v);
              if (precision) change({ precision });
            }}
            lit={target === 'precision'}
          />
          <Segmented
            legend="Context, in tokens"
            options={CONTEXTS.map((c) => ({
              value: String(c),
              label: `${c}K`,
              disabled: !now || c > now.model.maxContext,
            }))}
            value={now && String(now.context)}
            onChange={(v) => {
              const context = CONTEXTS.find((c) => String(c) === v);
              if (context) change({ context });
            }}
            note={contextNote(state.context, now?.model)}
            lit={target === 'context'}
          />
        </div>

        <div className="wf-result">
          <Tank memory={memory} changed={changed} setup={setup} isLit={target === 'tank'} />
          <div className="wf-side">
            <Status
              memory={memory}
              won={touched && now?.context === 256 && memory.free >= 0}
              live={touched}
            />
            <ul className="wf-rows" aria-label="What fills the memory">
              <PartRow
                part="cache"
                label="KV cache"
                value={now ? gib(memory.cache) : '?'}
                note={now ? `= ${short(now.result.cachePerToken)} KiB × ${now.context}K` : ''}
                change={changed.cache}
                isLit={target === 'cache'}
              />
              <PartRow
                part="weights"
                label="Weights"
                value={gib(memory.weights)}
                note={
                  now
                    ? `= ${short(now.model.params)}B × ${short(now.result.bits)} bits`
                    : 'as published'
                }
                change={changed.weights}
                isLit={target === 'weights'}
              />
              <PartRow part="runtime" label="Runtime, roughly" value={`~${gib(RUNTIME)}`} />
            </ul>
          </div>
        </div>

        <div className="wf-extra">
          <Swap show={segmentId === 'quantize' ? 'toy' : now ? 'speed' : 'boat'}>
            {{
              speed: <Speed {...(now ?? SOME_SETUP)} isLit={target === 'speed'} />,
              toy: <Toy target={target} />,
              boat: <p className="wf-boat">You’re going to need a bigger boat.</p>,
            }}
          </Swap>
        </div>

        <Hunt best={best} />
      </div>
    </div>
  );
}
