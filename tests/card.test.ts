import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { renderCard } from '../src/card.ts';
import { labelRows, meanLength, scanJsonl } from '../src/stats.ts';

async function withFixture(lines: string[], fn: (path: string) => Promise<void>): Promise<void> {
  const dir = await mkdtemp(join(tmpdir(), 'dcard-'));
  const file = join(dir, 'data.jsonl');
  try {
    await writeFile(file, lines.join('\n'), 'utf8');
    await fn(file);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

test('scanJsonl counts labels and skips bad lines', async () => {
  await withFixture([
    JSON.stringify({ text: 'alpha', label: 'keep' }),
    JSON.stringify({ text: 'beta', label: 'keep' }),
    JSON.stringify({ text: 'gamma', label: 'drop' }),
    'not json',
    JSON.stringify({ text: '', label: '' }),
    '',
  ], async (file) => {
    const stats = await scanJsonl(file);
    assert.equal(stats.records, 4);
    assert.equal(stats.skipped, 1);
    assert.equal(stats.missingText, 1);
    assert.equal(stats.missingLabel, 1);
    assert.equal(stats.duplicateTexts, 0);
    assert.deepEqual(labelRows(stats), [['keep', 2], ['drop', 1]]);
    assert.equal(meanLength(stats).toFixed(2), '4.67');
  });
});

test('scanJsonl counts duplicate text values', async () => {
  await withFixture([
    JSON.stringify({ text: 'same', label: 'a' }),
    JSON.stringify({ text: 'same', label: 'b' }),
  ], async (file) => {
    const stats = await scanJsonl(file);
    assert.equal(stats.duplicateTexts, 1);
  });
});

test('renderCard includes summary and label table', async () => {
  await withFixture([
    JSON.stringify({ text: 'one', label: 'a|b' }),
    JSON.stringify({ text: 'three', label: 'a|b' }),
    JSON.stringify({ text: 'x', label: 'c' }),
  ], async (file) => {
    const stats = await scanJsonl(file);
    const card = renderCard(stats, {
      title: 'Fixture',
      source: 'data.jsonl',
      license: 'CC0-1.0',
      generatedAt: '2026-01-01',
    });
    assert.ok(card.includes('# Dataset Card: Fixture'));
    assert.ok(card.includes('| a/b | 2 | 66.7% |'));
    assert.ok(card.includes('Records parsed: 3'));
    assert.ok(card.includes('License: CC0-1.0'));
  });
});
