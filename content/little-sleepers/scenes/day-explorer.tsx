import { useId, useState } from 'react';
import { useNarration } from '@teach-me/player';
import {
  clockTime,
  CUBS,
  napsOf,
  napText,
  pressureCurve,
  readDay,
  type Cub,
  type Day,
} from '../day-model';
import { Bear, C, Moon, T, type Mood } from '../visuals';
import './day-explorer.css';

const ORDER: readonly Cub[] = ['pip', 'juniper', 'moss'];

interface State {
  cub: Cub;
  day: Day;
}
const start = (cub: Cub): State => ({ cub, day: CUBS[cub].day });

/** What the narration shows until the learner takes over. */
function demo(segmentId: string | null, progress: number): State {
  if (segmentId !== 'try-nap') return start('juniper');
  if (progress < 0.25) return { cub: 'juniper', day: { ...CUBS.juniper.day, napLength: 0 } };
  if (progress < 0.5) {
    return { cub: 'moss', day: { ...CUBS.moss.day, napStart: 15.5, napLength: 1 } };
  }
  return start('moss');
}

// Chart geometry (viewBox units)
const X0 = 14;
const X1 = 306;
const FROM = 5;
const TO = 23;
const BASE = 172;
const HEIGHT = 118;
const x = (t: number) => X0 + ((t - FROM) / (TO - FROM)) * (X1 - X0);
const y = (p: number) => BASE - p * HEIGHT;

function DayChart({ cub, day, mood, title }: State & { mood: Mood; title: string }) {
  const model = CUBS[cub];
  const curve = pressureCurve(cub, day, TO);
  const line = curve.map(({ t, p }) => `${x(t).toFixed(1)} ${y(p).toFixed(1)}`).join(' L');
  const [n0, n1] = model.night;
  const bed = x(day.bedtime);
  const atBed = curve.reduce((best, c) => (c.t <= day.bedtime + 0.01 ? c : best));
  return (
    <svg
      className="ls-chart"
      viewBox="0 0 320 202"
      role="img"
      aria-label={`${model.name}'s day. Awake from ${clockTime(day.wake)}, bedtime ${clockTime(day.bedtime)}. The body clock says night from ${clockTime(n0)} to ${clockTime(n1)}. ${title}.`}
    >
      <rect width={320} height={202} fill={C.bg} />
      <rect
        x={x(n0)}
        y={22}
        width={x(n1) - x(n0)}
        height={BASE - 22}
        fill={C.moon}
        opacity={0.35}
      />
      <Moon x={(x(n0) + x(n1)) / 2 + 2} y={12} r={7} fill={C.moon} />

      <path
        d={`M${x(day.wake)} ${BASE} L${line} L${x(TO)} ${BASE} Z`}
        fill={C.sand}
        opacity={0.5}
      />
      <path d={`M${line}`} fill="none" stroke={C.sand} strokeWidth={2.5} strokeLinejoin="round" />

      {[
        { level: model.over, label: 'running over' },
        { level: model.ready, label: 'sleepy enough' },
      ].map(({ level, label }) => (
        <g key={label}>
          <path
            d={`M${X0} ${y(level)} H${X1}`}
            stroke={C.cream}
            strokeWidth={1}
            strokeDasharray="2 4"
            opacity={0.8}
          />
          <T x={X0} y={y(level) - 4} anchor="start" fill={C.cream}>
            {label}
          </T>
        </g>
      ))}

      {napsOf(cub, day).map(([a, b]) => (
        <g key={a}>
          <rect x={x(a)} y={BASE - 7} width={x(b) - x(a)} height={7} fill={C.mint} />
          {/* Short naps are narrower than the word, so it is centred above the block. */}
          <T
            x={(x(a) + x(b)) / 2}
            y={BASE - 11}
            fill={C.cream}
            stroke={C.bg}
            strokeWidth={3}
            paintOrder="stroke"
          >
            nap
          </T>
        </g>
      ))}

      <path d={`M${X0} ${BASE} H${X1}`} stroke={C.soft} />
      {[6, 9, 12, 15, 18, 21].map((h) => (
        <g key={h}>
          <path d={`M${x(h)} ${BASE} v4`} stroke={C.soft} />
          <T x={x(h)} y={BASE + 17} fill={C.soft}>
            {h === 12 ? 'noon' : `${h % 12} ${h < 12 ? 'am' : 'pm'}`}
          </T>
        </g>
      ))}

      <path d={`M${bed} ${BASE} V46`} stroke={C.cream} strokeWidth={2} />
      <circle cx={bed} cy={y(atBed.p)} r={4} fill={C.cream} stroke={C.deep} strokeWidth={1.5} />
      <Bear who={cub} mood={mood} x={bed} y={46} s={0.72} />
    </svg>
  );
}

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  text: string;
  lit: boolean;
  disabled?: boolean;
  onChange: (value: number) => void;
}

function Slider({ label, value, min, max, text, lit, disabled, onChange }: SliderProps) {
  const id = useId();
  return (
    <div className="ls-slider" data-lit={lit || undefined}>
      <label htmlFor={id}>{label}</label>
      <output htmlFor={id} aria-live="off">
        {text}
      </output>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={0.25}
        value={value}
        disabled={disabled}
        aria-valuetext={text}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}

/** Interactive: move a pretend day around and see whether sleep pressure and body clock line up. */
export function DayExplorer() {
  const { segmentId, segmentProgress, time, duration } = useNarration();
  const [own, setOwn] = useState<State | null>(null);
  const radio = useId();
  const { cub, day } = own ?? demo(time < duration ? segmentId : null, segmentProgress);
  const model = CUBS[cub];
  const reading = readDay(cub, day);
  const mood: Mood =
    reading.pressure === 'over'
      ? 'wild'
      : reading.pressure === 'ready' && reading.clock !== 'day'
        ? 'asleep'
        : 'awake';

  const change = (part: Partial<Day>) => setOwn({ cub, day: { ...day, ...part } });
  const talking = time < duration ? segmentId : null;
  const litBears = talking === 'pick-bear' && segmentProgress < 0.2;
  const litSliders = talking === 'pick-bear' && segmentProgress >= 0.2;
  const litNap = litSliders || (talking === 'try-nap' && segmentProgress < 0.5);

  return (
    <div className="ls-explorer">
      <div className="ls-picture">
        <DayChart cub={cub} day={day} mood={mood} title={reading.title} />
        <ul className="ls-legend">
          <li>
            <span className="ls-key ls-key-sand" aria-hidden="true" /> sleep pressure
          </li>
          <li>
            <span className="ls-key ls-key-moon" aria-hidden="true" /> body clock says night
          </li>
        </ul>
        <div className="ls-reading" aria-live={own ? 'polite' : 'off'}>
          <strong>{reading.title}</strong>
          <p>{reading.text}</p>
        </div>
      </div>

      <div className="ls-controls">
        <fieldset className="ls-bears" data-lit={litBears || undefined}>
          <legend>Whose day?</legend>
          {ORDER.map((c) => (
            <label key={c}>
              <input
                type="radio"
                name={radio}
                checked={c === cub}
                onChange={() => setOwn(start(c))}
              />
              <span>
                {CUBS[c].name}
                <small>{CUBS[c].age}</small>
              </span>
            </label>
          ))}
        </fieldset>
        <Slider
          label="Wakes up"
          value={day.wake}
          min={5.5}
          max={8.5}
          text={clockTime(day.wake)}
          lit={litSliders}
          onChange={(wake) => change({ wake })}
        />
        <Slider
          label={model.morningNap ? 'Afternoon nap' : 'Nap'}
          value={day.napLength}
          min={0}
          max={2.5}
          text={napText(day.napLength)}
          lit={litNap}
          onChange={(napLength) => change({ napLength })}
        />
        <Slider
          label="Nap starts"
          value={day.napStart}
          min={model.napMin}
          max={16.5}
          text={day.napLength === 0 ? 'no nap' : clockTime(day.napStart)}
          lit={litNap}
          disabled={day.napLength === 0}
          onChange={(napStart) => change({ napStart })}
        />
        <Slider
          label="Bedtime"
          value={day.bedtime}
          min={18}
          max={22}
          text={clockTime(day.bedtime)}
          lit={litSliders}
          onChange={(bedtime) => change({ bedtime })}
        />
        <button type="button" className="ls-reset" onClick={() => setOwn(start(cub))}>
          Back to {model.name}’s first day
        </button>
      </div>

      <p className="ls-disclaimer" data-lit={talking === 'just-a-sketch' || undefined}>
        A simplified sketch with made-up numbers. Not a prediction, and not a schedule to follow.
      </p>
    </div>
  );
}
