// Scene components for llm-architecture.
// All placeholders for now; each is replaced via the animate-scene skill.

export function RoundTripAnimation() {
  return <svg viewBox="0 0 320 180" role="img" aria-label="TODO: One prompt, one round trip" />;
}

export function AttentionByHandAnimation() {
  return <svg viewBox="0 0 320 180" role="img" aria-label="TODO: Attention, by hand" />;
}

export function AttentionAtScaleAnimation() {
  return (
    <svg viewBox="0 0 320 180" role="img" aria-label="TODO: 32 heads, positions, and a cache" />
  );
}

export function BlockAnimation() {
  return (
    <svg
      viewBox="0 0 320 180"
      role="img"
      aria-label="TODO: The block, and where 8 billion numbers live"
    />
  );
}

export function NextTokenExplorer() {
  return (
    <svg
      viewBox="0 0 320 180"
      role="img"
      aria-label="TODO: Scores to words, and how it learned them"
    />
  );
}

export function VariantsAnimation() {
  return <svg viewBox="0 0 320 180" role="img" aria-label="TODO: Same skeleton, swapped parts" />;
}

export function WillItFitExplorer() {
  return <svg viewBox="0 0 320 180" role="img" aria-label="TODO: Will it run on 32 GB?" />;
}

export function WhoDoesWhatExplorer() {
  return <svg viewBox="0 0 320 180" role="img" aria-label="TODO: Who works on which part" />;
}
