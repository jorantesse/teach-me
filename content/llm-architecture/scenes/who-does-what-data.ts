// Content of scene 8, from outline.md, "Role cards (scene 8)". Activities are paraphrased from job
// postings; what carries over, what to learn and distance are our judgment.

export const STAGES = [
  { id: 'data', label: 'Data' },
  // Soft hyphen: breaks in two on a phone.
  { id: 'pretraining', label: 'Pre\u00adtraining' },
  { id: 'post-training', label: 'Post-training' },
  { id: 'serving', label: 'Serving' },
  { id: 'product', label: 'Product' },
] as const;
export type StageId = (typeof STAGES)[number]['id'];

export type Region = 'research' | 'systems' | 'applied';

export const ROLE_IDS = ['scientist', 'research', 'systems', 'ai', 'deployed'] as const;
export type RoleId = (typeof ROLE_IDS)[number];

export interface Role {
  /** Short enough for one line of the map on a phone. */
  name: string;
  title: string;
  gist: string;
  region: Region;
  stages: readonly StageId[];
  /** Where the work happens, if that's what sets the role apart on the map. */
  place?: string;
  /** Lead words (bold) and the rest of the line. */
  days: readonly (readonly [lead: string, rest: string])[];
  math: readonly { idea: string; scene: number }[];
  mathDepth?: string;
  carries: readonly string[];
  learn: readonly string[];
  /** 1 = close to ordinary software engineering, 4 = far. */
  distance: 1 | 2 | 3 | 4;
}

const APPLIED_MATH = {
  math: [
    { idea: 'Tokens and context', scene: 1 },
    { idea: 'Sampling', scene: 5 },
    { idea: 'Cost of a long context', scene: 7 },
  ],
  mathDepth: 'mostly as intuition',
} as const;

export const ROLES: Readonly<Record<RoleId, Role>> = {
  scientist: {
    name: 'Research scientist',
    title: 'Research scientist',
    gist: 'The daily unit is the experiment.',
    region: 'research',
    stages: ['pretraining', 'post-training'],
    days: [
      ['Form a hypothesis', 'to test'],
      ['Run experiments,', 'from toy-sized to large'],
      ['Analyze', 'the results'],
      ['Build tools', 'to see what a model does inside'],
      ['Write up', 'what you found'],
    ],
    math: [
      { idea: 'Attention', scene: 2 },
      { idea: 'RoPE', scene: 3 },
      { idea: 'Residuals', scene: 4 },
      { idea: 'Loss', scene: 5 },
      { idea: 'Linear attention', scene: 6 },
    ],
    mathDepth: 'down to the derivations',
    carries: ['Experiment tooling', 'Debugging'],
    learn: ['Linear algebra', 'Statistics', 'A research track record'],
    distance: 4,
  },
  research: {
    name: 'Research engineer',
    title: 'Research engineer (training)',
    gist: 'Makes training methods work at scale.',
    region: 'research',
    stages: ['data', 'pretraining', 'post-training'],
    days: [
      ['Implement', 'training methods and scale them up'],
      ['Run experiments', 'on efficiency and quality'],
      ['Debug', 'anything from hardware errors to odd training curves'],
      ['Build', 'monitoring and evaluation'],
      ['Be on call', 'during big runs'],
    ],
    math: [
      { idea: 'Parameter counts', scene: 4 },
      { idea: 'Loss', scene: 5 },
      { idea: 'Block variants', scene: 6 },
    ],
    carries: ['Distributed systems', 'Observability', 'Staying calm on call'],
    learn: ['PyTorch or JAX', 'Training dynamics', 'Reading papers fast'],
    distance: 3,
  },
  systems: {
    name: 'Systems engineer',
    title: 'Training & inference systems engineer',
    gist: 'Keeps GPUs busy and tokens cheap.',
    region: 'systems',
    stages: ['pretraining', 'serving'],
    days: [
      ['Profile runs', 'to find the bottleneck: compute, network or storage'],
      ['Write GPU kernels', 'in low precision'],
      ['Design', 'request routing, batching and autoscaling for thousands of accelerators'],
      ['Support', 'new model architectures'],
    ],
    math: [
      { idea: 'KV cache', scene: 3 },
      { idea: 'Quantization', scene: 7 },
      { idea: 'Bandwidth', scene: 7 },
    ],
    carries: ['Performance work', 'Distributed systems', 'Rust or C++'],
    learn: ['GPU programming', 'GPU memory behavior', 'Model internals'],
    distance: 2,
  },
  ai: {
    name: 'AI engineer',
    title: 'AI engineer (applied)',
    gist: 'The model is a dependency you call.',
    region: 'applied',
    stages: ['product'],
    days: [
      ['Build', 'LLM features and agents'],
      ['Design', 'the context, tools and retrieval around the model'],
      ['Write evals', 'to test whether it works'],
      ['Study failures', 'from production and fix them'],
      ['Watch', 'cost and latency'],
    ],
    ...APPLIED_MATH,
    carries: ['Nearly everything: APIs, testing, production, product sense'],
    learn: ['Evals', 'Working with nondeterminism', 'When not to use a model'],
    distance: 1,
  },
  deployed: {
    name: 'Forward-deployed engineer',
    title: 'Forward-deployed engineer',
    gist: 'AI engineering at the customer.',
    region: 'applied',
    stages: ['product'],
    place: 'at a customer',
    days: [
      ['Build', 'production systems in the customer’s environment'],
      ['Take them', 'from prototype to launch'],
      ['Scope the work', 'and run evals'],
      ['Bring lessons back', 'to your product team'],
      ['Travel', 'to customers'],
    ],
    ...APPLIED_MATH,
    carries: ['Full-stack delivery', 'Consulting', 'Communication'],
    learn: ['Evals', 'The customer’s industry'],
    distance: 1,
  },
};

/** Percent, for AI engineer, ML engineer and research engineer. */
export type Shares = readonly [number, number, number];

export const AD_TITLES = ['AI engineer', 'ML engineer', 'Research engineer'] as const;

export const ADS: readonly { id: string; label: string; shares: Shares }[] = [
  { id: 'llms', label: 'LLMs', shares: [73.4, 50.3, 52.6] },
  { id: 'agents', label: 'Agents', shares: [62.0, 32.6, 35.3] },
  { id: 'evaluation', label: 'Evaluation or benchmarks', shares: [44.3, 41.1, 54.4] },
  { id: 'frameworks', label: 'PyTorch, TensorFlow or JAX', shares: [23.2, 52.0, 52.0] },
  { id: 'training', label: 'Training models', shares: [8.9, 20.9, 30.0] },
  { id: 'phd', label: 'A PhD', shares: [5.4, 16.6, 49.4] },
];

/** About people with these titles, not about ads. */
export const FROM_SOFTWARE: Shares = [32.6, 22.3, 22.3];

export const SURVEY = [
  { id: 'manual', label: 'Manual review', note: 'read the output yourself', share: 61 },
  { id: 'judge', label: 'LLM as judge', note: 'a model grades the output', share: 41 },
  { id: 'golden', label: 'Golden datasets', note: 'cases with known good answers', share: 27 },
] as const;

export const SOURCES = {
  ads: 'https://kello.ai/blog/hire-ai-engineers/',
  survey: 'https://www.notion.com/lp/ai-engineering-survey',
  surveyFigures:
    'https://www.conspicuoustechnologist.com/2026/07/aiwf-state-of-ai-engineering-survey/',
} as const;
