import { describe, expect, it } from 'vitest';
import { parseSpeed, SPEEDS } from './speed.js';

describe('parseSpeed', () => {
  it('round-trips every offered speed through its string form', () => {
    for (const s of SPEEDS) expect(parseSpeed(String(s))).toBe(s);
  });

  it('falls back to normal speed for missing or unknown values', () => {
    for (const v of [null, '', 'fast', '0', '3']) expect(parseSpeed(v)).toBe(1);
  });
});
