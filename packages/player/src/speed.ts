/** Narration playback rates offered to the learner. */
export const SPEEDS = [1, 1.1, 1.15, 1.2] as const;

export type Speed = (typeof SPEEDS)[number];

const STORAGE_KEY = 'teach-me:speed';

/** Maps any value to an offered speed; unknown values become normal speed. */
export function parseSpeed(value: unknown): Speed {
  return SPEEDS.find((s) => s === Number(value)) ?? 1;
}

/** The learner's last chosen speed (shared by all lessons on the site). */
export function loadSpeed(): Speed {
  try {
    return parseSpeed(localStorage.getItem(STORAGE_KEY));
  } catch {
    return 1; // storage unavailable or blocked
  }
}

export function saveSpeed(speed: Speed): void {
  try {
    localStorage.setItem(STORAGE_KEY, String(speed));
  } catch {
    // Storage unavailable or blocked: the choice just isn't remembered.
  }
}
