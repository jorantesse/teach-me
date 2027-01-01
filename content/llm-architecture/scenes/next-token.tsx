// Scene 5 — next-token (interactive): the real scores for the prompt as probabilities.
// Generate: temperature, top-p and sampling. Train: pick the word that came next, see the loss
// and which scores get pushed. The intro operates the controls until the learner touches one.
import { memo, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import {
  ActionButton,
  Readout,
  Segmented,
  Slider,
  Swap,
  Switch,
  lit,
  useGuidedState,
} from '../interactive';
import type { DemoStep } from '../interactive';
import type { Cues } from '../visuals';
import {
  SHOWN,
  TEMPERATURE,
  TRUE_WORDS,
  UNIFORM_LOSS,
  WORDS,
  distribution,
  draw,
  shares,
  trainingStep,
} from './next-token-model';
import type { Shares, TrueWord } from './next-token-model';
import './next-token.css';

type Mode = 'generate' | 'train';

interface Settings {
  mode: Mode;
  temperature: number;
  topP: boolean;
  word: TrueWord;
}

const INITIAL: Settings = { mode: 'generate', temperature: 1, topP: false, word: 'code' };

interface Draw {
  id: number;
  /** Index into WORDS, or null for a token from the tail. */
  index: number | null;
  temperature: number;
  topP: boolean;
}

/** Things the narration can point at. */
type Target =
  | 'mode'
  | 'temperature'
  | 'top-p'
  | 'sample'
  | 'loss'
  | 'scores'
  | 'bars'
  | 'targets'
  | 'arrows'
  | 'code'
  | 'problem'
  | 'rest';

/** What to point at instead when the learner is in the other mode. */
const ONLY_IN: Partial<Record<Target, Mode>> = {
  temperature: 'generate',
  'top-p': 'generate',
  sample: 'generate',
  loss: 'train',
  targets: 'train',
  arrows: 'train',
};

const tenth = (t: number) => Math.round(t * 10) / 10;

function demo({ at, dur }: Cues, { reducedMotion }: { reducedMotion: boolean }) {
  /** Moves the slider notch by notch, or in one go with reduced motion. */
  const slide = (from: number, to: number, start: number, seconds: number) => {
    const notches = reducedMotion ? 1 : Math.round(Math.abs(to - from) * 10);
    return Array.from({ length: notches }, (_, i) => ({
      at: start + (i / notches) * seconds,
      set: { temperature: tenth(from + ((to - from) * (i + 1)) / notches) },
    }));
  };
  const steps: DemoStep<Settings, Target>[] = [
    { at: 0, lit: 'scores' },
    { at: at('real-scores', 'Softmax'), lit: 'bars' },
    { at: at('real-scores', '"Code"'), lit: 'code' },
    { at: at('real-scores', '"problem"'), lit: 'problem' },
    { at: at('real-scores', 'then a long'), lit: 'rest' },

    { at: at('temperature'), lit: 'temperature' },
    ...slide(1, 0.2, at('temperature', 'Low,'), dur('temperature', 1)),
    ...slide(0.2, 2, at('temperature', 'High,'), dur('temperature', 1.4)),

    // At 0.6 the cut goes through the ten named words, so it's visible.
    { at: at('top-p'), lit: 'top-p' },
    ...slide(2, 0.6, at('top-p'), dur('top-p', 0.6)),
    { at: at('top-p', 'only'), set: { topP: true } },

    { at: at('loss'), set: { mode: 'train', word: 'code' }, lit: 'mode' },
    { at: at('loss', 'The loss'), lit: 'loss' },
    { at: at('loss', 'Surprised'), set: { word: 'kitchen' } },

    { at: at('shift-targets'), lit: 'targets' },
    { at: at('nudge'), set: { word: 'problem' }, lit: 'arrows' },

    {
      at: at('try-it'),
      set: { mode: 'generate', temperature: 1, topP: false, word: 'code' },
      lit: 'sample',
    },
    { at: at('try-it', 'hot and'), lit: 'temperature' },
    { at: at('try-it', 'Then switch'), lit: 'mode' },
  ];
  return steps;
}

// ---------------------------------------------------------------------------
// Numbers as text
// ---------------------------------------------------------------------------

const count = (n: number) => n.toLocaleString('en-US');

function percent(p: number): string {
  if (p === 0) return '0%';
  if (p > 1 - 1e-9) return '100%';
  if (p > 0.9995) return '>99.9%';
  return p < 0.0005 ? '<0.1%' : `${(p * 100).toFixed(1)}%`;
}

const probability = (p: number) => (p < 0.001 ? p.toFixed(6) : p.toFixed(p < 0.01 ? 4 : 3));

const width = (share: number): CSSProperties => ({ width: `${share * 100}%` });

// ---------------------------------------------------------------------------
// Bars
// ---------------------------------------------------------------------------

/** Points the way the score is pushed; its area grows with the size of the push. */
function Push({ size, up }: { size: number; up: boolean }) {
  const s = Math.max(4.5, 20 * Math.sqrt(size));
  const [x, y] = [s / 2, s * 0.45];
  return (
    <svg className="nt-push" viewBox="-10 -9 20 18" aria-hidden="true" data-up={up || undefined}>
      <path
        d={up ? `M${-x} ${y} L0 ${-y} L${x} ${y} Z` : `M${-x} ${-y} L0 ${y} L${x} ${-y} Z`}
        fill="currentColor"
      />
    </svg>
  );
}

interface RowProps {
  label: ReactNode;
  score?: number;
  p: number;
  /** Set in train mode: is this the word that came next? */
  isTrue?: boolean;
  /** Removed by top-p. */
  cut?: boolean;
  /** Id of the draw that landed here. */
  drawn?: number | undefined;
  isLit?: boolean;
  rest?: boolean;
  /** Shown in the track, behind the bar. */
  note?: string;
  /** Shown instead of the rounded percentage. */
  exact?: string;
}

function Row({ label, score, p, isTrue, cut, drawn, isLit = false, rest, note, exact }: RowProps) {
  return (
    <li
      className="nt-row"
      data-true={isTrue || undefined}
      data-cut={cut || undefined}
      data-drawn={drawn !== undefined || undefined}
      data-rest={rest || undefined}
      {...lit(isLit)}
    >
      {drawn !== undefined && <span key={drawn} className="nt-flash" aria-hidden="true" />}
      <span className="nt-label">
        {label}
        {isTrue && <span className="tm-visually-hidden"> (came next)</span>}
      </span>
      {score !== undefined && (
        <span className="nt-score">
          <span className="tm-visually-hidden">, score </span>
          {score.toFixed(2)}
        </span>
      )}
      {isTrue !== undefined && <Push size={isTrue ? 1 - p : p} up={isTrue} />}
      <span className="nt-track" aria-hidden="true">
        <span className="nt-bar" style={width(p)} />
        {note && <span className="nt-rank">{note}</span>}
      </span>
      <span className="nt-percent">
        <span className="tm-visually-hidden">, </span>
        {cut ? 'cut' : (exact ?? percent(p))}
        {isTrue !== undefined && (
          <span className="tm-visually-hidden">
            , pushed {isTrue ? 'up' : 'down'} by {probability(isTrue ? 1 - p : p)}
          </span>
        )}
      </span>
    </li>
  );
}

interface ChartProps {
  mode: Mode;
  temperature: number;
  topP: boolean;
  word: TrueWord;
  /** The last draw, if it was made with these settings (`draws` never change, so memo works). */
  drawn: Draw | null;
  target: Target | null;
}

/** Memoized: the scene re-renders every frame while the narration plays, this rarely changes. */
const Chart = memo(function Chart({ mode, temperature, topP, word, drawn, target }: ChartProps) {
  const train = mode === 'train';
  const t = train ? 1 : temperature;
  const s = shares(distribution(t, !train && topP));
  const step = trainingStep(word);
  const extra = train && step.rank > SHOWN;
  const inNamed = drawn !== null && drawn.index !== null && drawn.index < SHOWN;
  const column = target === 'scores' || target === 'bars' || target === 'arrows' ? target : null;
  const restCount = extra ? step.restCount : s.restCount;
  return (
    <div className="nt-chart" data-mode={mode}>
      <div className="nt-head" aria-hidden="true">
        <span>{t === 1 ? 'score' : `score ÷ ${t.toFixed(1)}`}</span>
        <span>probability</span>
      </div>
      {column && (
        <div className="nt-column" aria-hidden="true">
          <span data-column={column} />
        </div>
      )}
      <ul className="nt-rows" aria-label="Probability of the next token">
        {s.named.map((p, i) => {
          const w = WORDS[i];
          if (!w) return null;
          return (
            <Row
              key={w.text}
              label={w.text}
              score={w.score / t}
              p={p}
              cut={p === 0}
              drawn={inNamed && drawn.index === i ? drawn.id : undefined}
              isLit={target === w.text}
              {...(train ? { isTrue: w.text === word } : {})}
            />
          );
        })}
        {extra ? (
          <Row
            key="extra"
            label={word}
            score={step.score}
            p={step.p}
            isTrue
            note={`rank ${count(step.rank)}`}
            exact={`${(step.p * 100).toPrecision(2)}%`}
          />
        ) : (
          <li className="nt-gap" aria-hidden="true">
            ⋮
          </li>
        )}
        <Row
          key="rest"
          rest
          label={
            <>
              everything else
              <small>{restCount === 0 ? 'no tokens left' : `${count(restCount)} tokens`}</small>
            </>
          }
          p={extra ? step.rest : s.rest}
          cut={restCount === 0}
          drawn={drawn !== null && !inNamed ? drawn.id : undefined}
          isLit={target === 'rest'}
          {...(train ? { isTrue: false } : {})}
        />
      </ul>
    </div>
  );
});

/** The ten named words against everything else, on one strip with the halfway point marked. */
function Balance({ namedTotal, rest }: Shares) {
  const restWins = rest > namedTotal;
  return (
    <div className="nt-headline">
      <div className="nt-strip" aria-hidden="true">
        <span className="nt-named" style={width(namedTotal)} />
        <span className="nt-rest" style={width(rest)} />
        <i style={{ left: '50%' }} />
      </div>
      <p className="nt-ends">
        <span data-wins={!restWins || undefined}>ten named words {percent(namedTotal)}</span>
        <span data-wins={restWins || undefined}>everything else {percent(rest)}</span>
      </p>
    </div>
  );
}

const LOSS_MAX = 12.5;

function Loss({ word, isLit }: { word: TrueWord; isLit: boolean }) {
  const { p, loss } = trainingStep(word);
  return (
    <div className="nt-headline" {...lit(isLit)}>
      <div className="nt-ends">
        <Readout label="Loss" value={loss.toFixed(2)} note={`= −ln(${probability(p)})`} />
        <span>guessing {UNIFORM_LOSS.toFixed(1)}</span>
      </div>
      <div className="nt-strip nt-gauge" aria-hidden="true">
        <span style={width(loss / LOSS_MAX)} />
        <i style={{ left: `${(UNIFORM_LOSS / LOSS_MAX) * 100}%` }} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Draws
// ---------------------------------------------------------------------------

const HISTORY = 12;

const drawnText = (d: Draw) =>
  d.index === null ? '‹something from the tail›' : (WORDS[d.index]?.text ?? '');

/** Newest first; a new label starts wherever the settings changed. */
function History({ draws }: { draws: readonly Draw[] }) {
  if (draws.length === 0) return <p className="nt-history la-note">Your draws show up here.</p>;
  return (
    <ol className="nt-history" aria-label="Draws, newest first">
      {draws.map((d, i) => {
        const newer = draws[i - 1];
        const label = !newer || newer.temperature !== d.temperature || newer.topP !== d.topP;
        return (
          <li key={d.id}>
            {label && (
              <span className="la-note">
                <span className="tm-visually-hidden">temperature </span>
                {d.temperature.toFixed(1)}
                {d.topP && ' top-p'}:
              </span>
            )}
            <span className="nt-chip" data-tail={d.index === null || undefined}>
              {d.index === null ? '‹tail›' : drawnText(d)}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

// ---------------------------------------------------------------------------
// Scene
// ---------------------------------------------------------------------------

export function NextTokenExplorer() {
  const { state, lit: cue, update } = useGuidedState<Settings, Target>(INITIAL, demo);
  const [draws, setDraws] = useState<readonly Draw[]>([]);
  const { mode, temperature, topP, word } = state;
  const target = cue && (ONLY_IN[cue] ?? mode) !== mode ? 'mode' : cue;

  const current = distribution(temperature, topP);
  const last = draws[0];
  // The mark in the chart belongs to the settings it was drawn with.
  const drawn =
    last && mode === 'generate' && last.temperature === temperature && last.topP === topP
      ? last
      : null;

  const sample = () => {
    update({}); // From here on the learner is in charge.
    const index = draw(current);
    setDraws((prev) =>
      [{ id: (prev[0]?.id ?? 0) + 1, index, temperature, topP }, ...prev].slice(0, HISTORY),
    );
  };

  return (
    <div className="nt">
      <div className="nt-layout">
        <div className="nt-mode">
          <Segmented
            legend="Mode"
            hideLegend
            options={[
              { value: 'generate', label: 'Generate' },
              { value: 'train', label: 'Train' },
            ]}
            value={mode}
            onChange={(next) => update({ mode: next })}
            lit={target === 'mode'}
          />
        </div>

        <p className="nt-sentence">
          The bug is not in my code, it is in the{' '}
          {mode === 'train' ? (
            <span className="nt-chip" data-true>
              {word}
            </span>
          ) : (
            <output>
              {last ? (
                <span
                  key={last.id}
                  className="nt-chip nt-new"
                  data-tail={last.index === null || undefined}
                >
                  <span className="tm-visually-hidden">draw {last.id}: </span>
                  {drawnText(last)}
                </span>
              ) : (
                <span className="nt-chip" data-empty>
                  ?
                </span>
              )}
            </output>
          )}
        </p>

        <div className="nt-controls">
          <Swap show={mode}>
            {{
              generate: (
                <div className="nt-panel">
                  <Slider
                    label="Temperature"
                    {...TEMPERATURE}
                    value={temperature}
                    onChange={(v) => update({ temperature: tenth(v) })}
                    format={(v) => v.toFixed(1)}
                    lit={target === 'temperature'}
                  />
                  <Switch
                    label="Top-p 0.9"
                    checked={topP}
                    onChange={(checked) => update({ topP: checked })}
                    lit={target === 'top-p'}
                  >
                    {topP
                      ? `${count(current.candidates)} ${current.candidates === 1 ? 'candidate survives' : 'candidates survive'}`
                      : `off: ${count(current.candidates)} candidates`}
                  </Switch>
                  <div className="nt-sample">
                    <ActionButton onClick={sample} lit={target === 'sample'}>
                      Sample
                    </ActionButton>
                    <History draws={draws} />
                  </div>
                </div>
              ),
              train: (
                <div className="nt-panel">
                  <Segmented
                    legend="The word that came next"
                    options={TRUE_WORDS.map((w) => ({ value: w, label: w }))}
                    value={word}
                    onChange={(next) => update({ word: next })}
                  />
                  <table className="nt-targets" {...lit(target === 'targets')}>
                    <caption>Parallel training · one position per column</caption>
                    <tbody>
                      <tr>
                        <th scope="row">Input</th>
                        <td>The</td>
                        <td>bug</td>
                        <td>is</td>
                      </tr>
                      <tr>
                        <th scope="row">Target</th>
                        <td>bug</td>
                        <td>is</td>
                        <td>not</td>
                      </tr>
                    </tbody>
                  </table>
                  <ul className="nt-legend" {...lit(target === 'arrows')}>
                    <li>
                      <Push size={0.6} up /> target direction · 1 − p
                    </li>
                    <li>
                      <Push size={0.6} up={false} /> other logits · −p
                    </li>
                  </ul>
                  <p className="la-note">
                    Logit gradient = p − target (1 or 0). Arrows show descent. The optimizer updates
                    weights, so scores change together.
                  </p>
                </div>
              ),
            }}
          </Swap>
        </div>

        <div className="nt-result">
          <Swap show={mode}>
            {{
              generate: <Balance {...shares(current)} />,
              train: <Loss word={word} isLit={target === 'loss'} />,
            }}
          </Swap>
          <Chart
            mode={mode}
            temperature={temperature}
            topP={topP}
            word={word}
            drawn={drawn}
            target={target}
          />
        </div>
      </div>
    </div>
  );
}
