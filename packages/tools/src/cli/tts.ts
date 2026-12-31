/**
 * Generate narration audio for a lesson.
 * Usage: npm run tts -- <slug> [--scene <id>] [--force]
 */
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { loadConfig } from '../config.js';
import { lessonDir, loadLesson } from '../lessons.js';
import { GeminiTtsClient } from '../tts/client.js';
import { generateNarration } from '../tts/generate.js';

async function main(argv: string[]): Promise<void> {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: { force: { type: 'boolean', default: false }, scene: { type: 'string' } },
  });
  const { force, scene } = values;
  const [slug, ...extra] = positionals;
  if (!slug || extra.length > 0) {
    throw new Error('Usage: npm run tts -- <slug> [--scene <id>] [--force]');
  }

  const lesson = await loadLesson(slug);
  const config = loadConfig();
  const client = new GeminiTtsClient(config.geminiApiKey);
  const { generated, skipped, removed } = await generateNarration({
    lesson,
    outDir: join(lessonDir(slug), 'generated'),
    client,
    force,
    ...(scene !== undefined ? { scene } : {}),
    log: (msg) => console.log(msg),
  });
  console.log(
    `${slug}: ${generated.length} generated, ${skipped.length} unchanged, ${removed.length} removed (model ${client.model})`,
  );
}

main(process.argv.slice(2)).catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
