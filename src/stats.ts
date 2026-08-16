import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';

export type DatasetStats = {
  filePath: string;
  records: number;
  skipped: number;
  missingText: number;
  missingLabel: number;
  duplicateTexts: number;
  labelCounts: Map<string, number>;
  minLength: number;
  maxLength: number;
  totalChars: number;
};

export function emptyStats(filePath: string): DatasetStats {
  return {
    filePath,
    records: 0,
    skipped: 0,
    missingText: 0,
    missingLabel: 0,
    duplicateTexts: 0,
    labelCounts: new Map<string, number>(),
    minLength: Number.POSITIVE_INFINITY,
    maxLength: 0,
    totalChars: 0,
  };
}

export async function scanJsonl(filePath: string): Promise<DatasetStats> {
  const stats = emptyStats(filePath);
  const seen = new Set<string>();
  const input = createReadStream(filePath, { encoding: 'utf8' });
  const lines = createInterface({ input, crlfDelay: Infinity });

  for await (const raw of lines) {
    const line = raw.trim();
    if (line === '') {
      continue;
    }
    let value: unknown;
    try {
      value = JSON.parse(line);
    } catch {
      stats.skipped += 1;
      continue;
    }
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      stats.skipped += 1;
      continue;
    }
    const record = value as Record<string, unknown>;
    stats.records += 1;
    const text = record.text;
    if (typeof text === 'string' && text.length > 0) {
      stats.totalChars += text.length;
      stats.minLength = Math.min(stats.minLength, text.length);
      stats.maxLength = Math.max(stats.maxLength, text.length);
      if (seen.has(text)) {
        stats.duplicateTexts += 1;
      } else {
        seen.add(text);
      }
    } else {
      stats.missingText += 1;
    }
    const label = record.label;
    if (typeof label === 'string' && label.trim() !== '') {
      const key = label.trim();
      stats.labelCounts.set(key, (stats.labelCounts.get(key) ?? 0) + 1);
    } else {
      stats.missingLabel += 1;
    }
  }
  if (stats.records === 0 || stats.minLength === Number.POSITIVE_INFINITY) {
    stats.minLength = 0;
  }
  return stats;
}

export function labelRows(stats: DatasetStats): Array<[string, number]> {
  return [...stats.labelCounts.entries()].sort((a, b) => {
    if (b[1] !== a[1]) return b[1] - a[1];
    return a[0].localeCompare(b[0]);
  });
}

export function meanLength(stats: DatasetStats): number {
  const withText = stats.records - stats.missingText;
  if (withText <= 0) return 0;
  return stats.totalChars / withText;
}
