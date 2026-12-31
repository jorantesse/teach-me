// The math behind scene 5, without React: scores → probabilities (temperature, top-p), sampling,
// loss, and the push on each score. All numbers are measured; see outline.md, "Reference data".

export const VOCAB = 151_936;
/** Loss of a uniform guess over the vocabulary. */
export const UNIFORM_LOSS = Math.log(VOCAB);
export const TOP_P = 0.9;
/** The chart names this many words; ranks 11 to 20 are folded into "everything else". */
export const SHOWN = 10;

export interface Word {
  text: string;
  /** The model's raw score (logit). */
  score: number;
}

/** The 20 highest scores for the next token, in order. */
export const WORDS: readonly Word[] = [
  { text: 'code', score: 20.81 },
  { text: 'problem', score: 20.14 },
  { text: 'test', score: 19.72 },
  { text: 'system', score: 19.44 },
  { text: 'way', score: 18.69 },
  { text: 'environment', score: 18.62 },
  { text: 'logic', score: 18.2 },
  { text: 'data', score: 18.2 },
  { text: 'input', score: 18.18 },
  { text: 'library', score: 18.15 },
  { text: 'question', score: 17.64 },
  { text: 'testing', score: 17.46 },
  { text: 'API', score: 17.43 },
  { text: 'server', score: 17.24 },
  { text: 'model', score: 17.17 },
  { text: 'Python', score: 17.15 },
  { text: 'compiler', score: 17.1 },
  { text: 'judge', score: 17.09 },
  { text: 'website', score: 17.04 },
  { text: 'algorithm', score: 17.0 },
];

export const TEMPERATURE = { min: 0.2, max: 2, step: 0.1 } as const;

/**
 * The other 151,916 tokens, per temperature from 0.2 in steps of 0.1: `lse` is
 * log(Σ exp(score / T)) over them, `survivors` is how many tokens top-p keeps of the whole
 * vocabulary (used only above 20; below that it follows from WORDS).
 */
const TAIL: readonly (readonly [lse: number, survivors: number])[] = [
  [86.69, 1],
  [58.893, 2],
  [45.152, 2],
  [37.02, 3],
  [31.69, 5],
  [27.964, 12],
  [25.242, 69],
  [23.189, 318],
  [21.603, 1258],
  [20.354, 3465],
  [19.355, 7226],
  [18.543, 12613],
  [17.875, 19650],
  [17.319, 28017],
  [16.85, 37086],
  [16.452, 46064],
  [16.111, 54425],
  [15.815, 61948],
  [15.557, 68601],
];

const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);

export interface Distribution {
  /** Probability per entry of WORDS; 0 if top-p cut it. */
  words: readonly number[];
  /** Probability of all tokens outside WORDS together. */
  tail: number;
  /** How many tokens can be drawn. */
  candidates: number;
}

/** Softmax of scores / temperature, optionally cut to the likeliest tokens that reach 90%. */
export function distribution(temperature: number, topP = false): Distribution {
  const row = TAIL[Math.round((temperature - TEMPERATURE.min) / TEMPERATURE.step)];
  if (!row) throw new RangeError(`No tail data for temperature ${temperature}`);
  const [lse, survivors] = row;
  const weights = WORDS.map((w) => Math.exp(w.score / temperature));
  const total = sum(weights) + Math.exp(lse);
  const words = weights.map((w) => w / total);
  const tail = Math.exp(lse) / total;
  if (!topP) return { words, tail, candidates: VOCAB };

  let mass = 0;
  for (const [i, p] of words.entries()) {
    mass += p;
    if (mass >= TOP_P) {
      const kept = mass;
      return { words: words.map((q, j) => (j <= i ? q / kept : 0)), tail: 0, candidates: i + 1 };
    }
  }
  // The cut falls inside the tail: all 20 words stay, and the tail fills up to 90%.
  return {
    words: words.map((p) => p / TOP_P),
    tail: (TOP_P - mass) / TOP_P,
    candidates: survivors,
  };
}

/** What the chart shows: ten words, and everything else as one bar. */
export interface Shares {
  named: readonly number[];
  namedTotal: number;
  rest: number;
  /** Tokens in `rest` that can be drawn. */
  restCount: number;
}

export function shares(d: Distribution): Shares {
  const named = d.words.slice(0, SHOWN);
  return {
    named,
    namedTotal: sum(named),
    rest: sum(d.words.slice(SHOWN)) + d.tail,
    restCount: Math.max(0, d.candidates - SHOWN),
  };
}

/**
 * Draws one token; `random` is uniform in [0, 1). Returns an index into WORDS, or null for a
 * token from the tail, which has no name in the data.
 */
export function draw(d: Distribution, random = Math.random()): number | null {
  let left = random * (sum(d.words) + d.tail);
  let last: number | null = null;
  for (const [i, p] of d.words.entries()) {
    if (p === 0) continue;
    if (left < p) return i;
    left -= p;
    last = i;
  }
  // Without a tail, only rounding can get here.
  return d.tail > 0 ? null : last;
}

// ---------------------------------------------------------------------------
// Training
// ---------------------------------------------------------------------------

export const TRUE_WORDS = ['code', 'problem', 'compiler', 'kitchen'] as const;
export type TrueWord = (typeof TRUE_WORDS)[number];

const KITCHEN = { text: 'kitchen', score: 11.41, rank: 2721 };

export interface TrainingStep {
  score: number;
  rank: number;
  /** Probability the model gave the true word (at temperature 1). */
  p: number;
  loss: number;
  /** "Everything else" without the true word, if that isn't one of the ten. */
  rest: number;
  restCount: number;
}

export function trainingStep(word: TrueWord): TrainingStep {
  const d = distribution(1);
  const s = shares(d);
  const index = WORDS.findIndex((w) => w.text === word);
  const known = WORDS[index];
  const { score, rank } = known ? { score: known.score, rank: index + 1 } : KITCHEN;
  // Any score turns into a probability by comparing it with one whose probability is known.
  const p = Math.exp(score - (WORDS[0]?.score ?? 0)) * (d.words[0] ?? 0);
  const inRest = rank > SHOWN;
  return {
    score,
    rank,
    p,
    loss: -Math.log(p),
    rest: s.rest - (inRest ? p : 0),
    restCount: s.restCount - (inRest ? 1 : 0),
  };
}
