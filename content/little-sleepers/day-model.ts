// The explorer's toy model of one day. Numbers are picked to look plausible and to move in the
// right direction, not fitted to data: the scene calls it a sketch, on screen and aloud.
import type { Who } from './visuals';

export type Cub = Exclude<Who, 'grownup'>;

export interface Day {
  /** Clock times in hours, e.g. 19.5 = 7:30 pm. */
  wake: number;
  napStart: number;
  /** Hours; 0 = no nap. */
  napLength: number;
  bedtime: number;
}

interface CubModel {
  name: string;
  age: string;
  day: Day;
  /** Time constant of rising pressure, in hours awake. Younger cubs fill up faster. */
  rise: number;
  /** Pressure at which the cub is sleepy enough, and at which the jar runs over. */
  ready: number;
  over: number;
  /** When the body clock says night. Fixed: it moves over days, not within one. */
  night: readonly [number, number];
  napMin: number;
  /** Short nap a while after waking (baby only): hours after waking, and length. */
  morningNap?: readonly [number, number];
}

export const CUBS: Readonly<Record<Cub, CubModel>> = {
  pip: {
    name: 'Pip',
    age: 'baby',
    day: { wake: 6.5, napStart: 13.75, napLength: 1.5, bedtime: 19 },
    rise: 5.5,
    ready: 0.47,
    over: 0.68,
    night: [18.5, 20.25],
    napMin: 13,
    morningNap: [2.75, 1.25],
  },
  juniper: {
    name: 'Juniper',
    age: '3',
    day: { wake: 6.75, napStart: 13, napLength: 1, bedtime: 19.75 },
    rise: 9,
    ready: 0.52,
    over: 0.77,
    night: [19, 20.5],
    napMin: 11,
  },
  moss: {
    name: 'Moss',
    age: 'nearly 5',
    day: { wake: 7, napStart: 13, napLength: 0, bedtime: 20 },
    rise: 12,
    ready: 0.58,
    over: 0.74,
    night: [19.25, 20.75],
    napMin: 11,
  },
};

const START_PRESSURE = 0.1;
const NAP_DECAY = 1.2;
const NIGHT_DECAY = 3;

export type Span = readonly [from: number, to: number];

/** Naps of the day. A nap that would run into bedtime is cut short. */
export function napsOf(cub: Cub, day: Day): Span[] {
  const naps: Span[] = [];
  const m = CUBS[cub].morningNap;
  if (m) naps.push([day.wake + m[0], day.wake + m[0] + m[1]]);
  const end = Math.min(day.napStart + day.napLength, day.bedtime - 0.25);
  if (end > day.napStart) naps.push([day.napStart, end]);
  return naps;
}

/** Sleep pressure (0..1) from waking up to `until`, as points for drawing. */
export function pressureCurve(cub: Cub, day: Day, until: number): { t: number; p: number }[] {
  const naps = napsOf(cub, day);
  const dt = 1 / 12;
  const points = [{ t: day.wake, p: START_PRESSURE }];
  let p = START_PRESSURE;
  for (let i = 0; day.wake + i * dt < until; i++) {
    const t = day.wake + (i + 0.5) * dt;
    if (t > day.bedtime) p *= Math.exp(-dt / NIGHT_DECAY);
    else if (naps.some(([a, b]) => t > a && t < b)) p *= Math.exp(-dt / NAP_DECAY);
    else p = 1 - (1 - p) * Math.exp(-dt / CUBS[cub].rise);
    points.push({ t: day.wake + (i + 1) * dt, p });
  }
  return points;
}

export interface Reading {
  pressure: 'low' | 'ready' | 'over';
  clock: 'day' | 'night' | 'late';
  title: string;
  text: string;
}

const MESSAGES: Record<`${Reading['pressure']}-${Reading['clock']}`, readonly [string, string]> = {
  'low-day': [
    'Not yet, on both counts',
    'The jar is low and the clock still says day. This could be a long, chatty evening in the dark.',
  ],
  'ready-day': [
    'The jar is ready, the clock isn’t',
    'Sleepy enough, but the body still hears daytime. Settling may take a while, and nobody did anything wrong.',
  ],
  'over-day': [
    'Worn out before the clock is ready',
    'A tired cub, and a clock that still says day. Some families keep this stretch very quiet, or move bedtime a little earlier.',
  ],
  'low-night': [
    'The clock is ready, the jar isn’t',
    'It’s night, but there is not much pressure yet. A long or late nap can do this. Expect requests for water.',
  ],
  'ready-night': [
    'Lined up',
    'A full jar and a clock that says night. Falling asleep may come easier. (May. Nobody is promising anything.)',
  ],
  'over-night': [
    'Past tired',
    'The clock says night, but the jar is running over. This is where tears, or wild giggles, tend to live.',
  ],
  'low-late': [
    'Late, and still not very sleepy',
    'The clock’s door has been open for a while, but the jar isn’t full. Probably quite a party.',
  ],
  'ready-late': [
    'A later night',
    'Sleepy enough, but later than this clock’s usual opening. Often fine. The morning may come at its usual time anyway.',
  ],
  'over-late': [
    'A long day and a late night',
    'The jar is running over. It happens: birthdays, travel, life. One night is just one night.',
  ],
};

export function readDay(cub: Cub, day: Day): Reading {
  const { ready, over, night } = CUBS[cub];
  const p = pressureCurve(cub, day, day.bedtime).at(-1)?.p ?? 0;
  const pressure = p < ready ? 'low' : p > over ? 'over' : 'ready';
  const clock = day.bedtime < night[0] ? 'day' : day.bedtime > night[1] ? 'late' : 'night';
  const [title, text] = MESSAGES[`${pressure}-${clock}`];
  return { pressure, clock, title, text };
}

/** 19.75 → "7:45 pm" */
export function clockTime(h: number): string {
  const minutes = Math.round(h * 60);
  const hour = Math.floor(minutes / 60);
  return `${((hour + 11) % 12) + 1}:${String(minutes % 60).padStart(2, '0')} ${hour < 12 ? 'am' : 'pm'}`;
}

export function napText(hours: number): string {
  const minutes = Math.round(hours * 60);
  if (minutes === 0) return 'no nap';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h > 0 ? `${h} h` : '', m > 0 ? `${m} min` : ''].filter(Boolean).join(' ');
}
