import { basename } from 'node:path';
import type { DatasetStats } from './stats.ts';
import { labelRows, meanLength } from './stats.ts';

export type CardOptions = {
  title: string;
  source?: string;
  license?: string;
  generatedAt?: string;
};

function escapeCell(value: string): string {
  return value.replaceAll('|', '/').replaceAll('\n', ' ');
}

function share(count: number, total: number): string {
  if (total === 0) return '0.0%';
  return `${((count / total) * 100).toFixed(1)}%`;
}

export function renderCard(stats: DatasetStats, options: CardOptions): string {
  const source = options.source ?? basename(stats.filePath);
  const license = options.license ?? 'not specified';
  const generatedAt = options.generatedAt ?? 'not recorded';
  const rows = labelRows(stats);
  const labeled = stats.records - stats.missingLabel;
  const mean = meanLength(stats).toFixed(1);
  const lines: string[] = [];
  lines.push(`# Dataset Card: ${options.title}`);
  lines.push('');
  lines.push('## Summary');
  lines.push('');
  lines.push('- Source: `' + source + '`');
  lines.push(`- Records parsed: ${stats.records}`);
  lines.push(`- Malformed or non-object lines: ${stats.skipped}`);
  lines.push(`- Missing text: ${stats.missingText}`);
  lines.push(`- Missing label: ${stats.missingLabel}`);
  lines.push(`- Duplicate texts: ${stats.duplicateTexts}`);
  lines.push(`- Generated: ${generatedAt}`);
  lines.push('');
  lines.push('## Label distribution');
  lines.push('');
  if (rows.length === 0) {
    lines.push('No labelled records were found.');
  } else {
    lines.push('| Label | Count | Share |');
    lines.push('| --- | ---: | ---: |');
    for (const [label, count] of rows) {
      lines.push('| ' + escapeCell(label) + ' | ' + count + ' | ' + share(count, labeled) + ' |');
    }
  }
  lines.push('');
  lines.push('## Text length');
  lines.push('');
  lines.push(`- Minimum: ${stats.minLength}`);
  lines.push(`- Maximum: ${stats.maxLength}`);
  lines.push(`- Mean: ${mean}`);
  lines.push(`- Total characters: ${stats.totalChars}`);
  lines.push('');
  lines.push('## Notes');
  lines.push('');
  lines.push('This card is generated from JSONL statistics only. Review label definitions, provenance, consent, and filtering choices before release.');
  lines.push('');
  lines.push(`License: ${license}`);
  lines.push('');
  return lines.join('\n');
}
