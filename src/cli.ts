#!/usr/bin/env node
import { mkdir, writeFile } from 'node:fs/promises';
import { basename, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { renderCard } from './card.ts';
import { scanJsonl } from './stats.ts';

const usage = `Usage: dcard <data.jsonl> --out <CARD.md> [options]

Options:
  -o, --out <path>      output Markdown file (required)
      --title <text>    card title (default: input file name)
      --license <text>  license note for the card
      --source <text>   source label shown in the card
  -h, --help            show this help
`;

export async function run(argv: string[]): Promise<number> {
  let parsed;
  try {
    parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        out: { type: 'string', short: 'o' },
        title: { type: 'string' },
        license: { type: 'string' },
        source: { type: 'string' },
        help: { type: 'boolean', short: 'h' },
      },
    });
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    console.error(usage);
    return 2;
  }

  if (parsed.values.help) {
    console.log(usage.trimEnd());
    return 0;
  }

  const inputPath = parsed.positionals[0];
  const outPath = parsed.values.out;
  if (!inputPath || !outPath) {
    console.error('Expected an input JSONL file and --out.');
    console.error(usage);
    return 2;
  }

  try {
    const stats = await scanJsonl(inputPath);
    const title = parsed.values.title ?? basename(inputPath).split('.')[0];
    const card = renderCard(stats, {
      title,
      source: parsed.values.source ?? basename(inputPath),
      license: parsed.values.license,
      generatedAt: new Date().toISOString().slice(0, 10),
    });
    await mkdir(dirname(outPath), { recursive: true });
    await writeFile(outPath, card, 'utf8');
    console.log(`wrote ${outPath}`);
    return 0;
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 2;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  run(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  });
}
