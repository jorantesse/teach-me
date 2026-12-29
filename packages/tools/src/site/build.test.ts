import { existsSync, mkdirSync, mkdtempSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { emptyDir } from './build.js';

describe('emptyDir', () => {
  it('removes all contents but keeps the same directory', () => {
    const dir = mkdtempSync(join(tmpdir(), 'teach-me-'));
    mkdirSync(join(dir, 'lesson', 'assets'), { recursive: true });
    writeFileSync(join(dir, 'lesson', 'assets', 'a.js'), '');
    writeFileSync(join(dir, '.nojekyll'), '');
    const { ino } = statSync(dir);

    emptyDir(dir);

    expect(readdirSync(dir)).toEqual([]);
    expect(statSync(dir).ino).toBe(ino);
  });

  it('creates a missing directory', () => {
    const dir = join(mkdtempSync(join(tmpdir(), 'teach-me-')), 'a', 'b');
    emptyDir(dir);
    expect(existsSync(dir)).toBe(true);
  });
});
