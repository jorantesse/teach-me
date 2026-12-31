// Scene components for llm-architecture: one file per scene in ./scenes, re-exported here.
// Shared look (chips, strips, model parts, narration cues) lives in ./visuals.tsx.
// Controls for interactive scenes live in ./interactive.tsx.
export { RoundTripAnimation } from './scenes/round-trip';
export { AttentionByHandAnimation } from './scenes/attention-by-hand';
export { AttentionAtScaleAnimation } from './scenes/attention-at-scale';
export { BlockAnimation } from './scenes/block';
export { VariantsAnimation } from './scenes/variants';
export { NextTokenExplorer } from './scenes/next-token';
export { WillItFitExplorer } from './scenes/will-it-fit';
export { WhoDoesWhatExplorer } from './scenes/who-does-what';
