// Calculator behind scene 7 (will-it-fit): what a model needs on a 32 GiB card. Data and formulas:
// "GPU calculator (scene 7)" in outline.md. Published sizes are in GB (10^9 bytes); they are
// converted here, everything exported is in GiB.

export const PRECISIONS = [16, 8, 4] as const;
export type Precision = (typeof PRECISIONS)[number];

/** In K tokens (1K = 1,024). */
export const CONTEXTS = [8, 32, 40, 128, 256] as const;
export type Context = (typeof CONTEXTS)[number];

const K = 1024;
const GIB = 2 ** 30;
const gib = (gb: number) => (gb * 1e9) / GIB;

/** Treats the card's 32 GB as 32 GiB. */
export const BUDGET = 32;
/** An assumption: what the driver and the inference software take. */
export const RUNTIME = 1.5;
/** RTX 5090: 1,792 GB/s. */
export const BANDWIDTH = gib(1792);

export type ModelId =
  'Qwen3-8B' | 'Qwen3-32B' | 'Qwen3-30B-A3B' | 'Qwen3.8-27B' | 'Qwen3.6-35B-A3B';

export interface Model {
  id: ModelId;
  /** Billions of parameters. */
  params: number;
  /** Billions read per token; set for mixture-of-experts models only. */
  active?: number;
  /** Published maximum, in K tokens. */
  maxContext: Context;
  /** Cache bytes per token. */
  cacheBytes: number;
  /** Size of the weights file in GB, per precision. */
  fileGB: Readonly<Record<Precision, number>>;
}

export const MODELS: readonly Model[] = [
  {
    id: 'Qwen3-8B',
    params: 8.19,
    maxContext: 40,
    cacheBytes: 147_456,
    fileGB: { 16: 16.38, 8: 8.71, 4: 5.028 },
  },
  {
    id: 'Qwen3-32B',
    params: 32.76,
    maxContext: 40,
    cacheBytes: 262_144,
    fileGB: { 16: 65.52, 8: 34.818, 4: 19.762 },
  },
  {
    id: 'Qwen3-30B-A3B',
    params: 30.53,
    active: 3.04,
    maxContext: 40,
    cacheBytes: 98_304,
    fileGB: { 16: 61.07, 8: 32.484, 4: 18.557 },
  },
  {
    id: 'Qwen3.8-27B',
    params: 27.78,
    maxContext: 256,
    cacheBytes: 65_536,
    fileGB: { 16: 55.56, 8: 29.047, 4: 16.564 },
  },
  {
    id: 'Qwen3.6-35B-A3B',
    params: 35.95,
    active: 3,
    maxContext: 256,
    cacheBytes: 20_480,
    fileGB: { 16: 71.9, 8: 36.903, 4: 22.135 },
  },
];

export function findModel(id: ModelId): Model {
  const model = MODELS.find((m) => m.id === id);
  if (!model) throw new Error(`Unknown model "${id}"`);
  return model;
}

/** The bonus model: only its published file size is known. */
export const DEEPSEEK = { id: 'DeepSeek-V4-Flash', weights: gib(159.6) } as const;

/** Memory in GiB. */
export interface Load {
  weights: number;
  cache: number;
  total: number;
  /** Negative when it doesn't fit. */
  free: number;
}

export function load(weights: number, cache: number): Load {
  const total = weights + cache + RUNTIME;
  return { weights, cache, total, free: BUDGET - total };
}

export interface Estimate extends Load {
  /** Bits per parameter in the real file, scales included. */
  bits: number;
  /** Cache per token, in KiB. */
  cachePerToken: number;
  /** GiB of weights read for each new token. */
  read: number;
  /** Peak bandwidth divided by estimated weight traffic. */
  speed: number;
  withCache: number;
}

export function estimate(model: Model, precision: Precision, context: Context): Estimate {
  const fileGB = model.fileGB[precision];
  const weights = gib(fileGB);
  const read = weights * ((model.active ?? model.params) / model.params);
  const cache = (model.cacheBytes * context * K) / GIB;
  return {
    ...load(weights, cache),
    bits: (fileGB * 8) / model.params,
    cachePerToken: model.cacheBytes / K,
    read,
    speed: BANDWIDTH / read,
    withCache: BANDWIDTH / (read + cache),
  };
}

// ---------------------------------------------------------------------------
// Toy quantization: four weights, stored as 4-bit integers and one shared scale
// ---------------------------------------------------------------------------

const weights = [0.12, -0.5, 0.33, 0.07];
/** The largest weight becomes ±7, the largest 4-bit integer. */
const scale = Math.max(...weights.map(Math.abs)) / 7;
const integers = weights.map((w) => Math.round(w / scale));
export const TOY = { weights, scale, integers, restored: integers.map((i) => i * scale) };
