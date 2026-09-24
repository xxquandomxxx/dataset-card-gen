# dataset-card-gen

`dataset-card-gen` turns JSONL dataset statistics into a Markdown dataset card. It is a small, dependency-free TypeScript CLI for quick dataset reviews and release notes.

## Quick start

```sh
node --experimental-strip-types src/cli.ts data.jsonl --out CARD.md
```

Or use the package script:

```sh
npm start -- data.jsonl --out CARD.md --title "Review set"
```

## Input

Each non-empty line should be a JSON object. `text` and `label` are read when present.

```jsonl
{"text":"refund request","label":"support"}
{"text":"invoice copy","label":"billing"}
```

## Flags

| Flag | Required | Description |
| --- | --- | --- |
| `--out`, `-o` | yes | Output Markdown path. Parent directories are created. |
| `--title` | no | Card heading. Defaults to the input filename without its extension. |
| `--license` | no | License line written at the end of the card. |
| `--source` | no | Source label shown in the summary. Defaults to the input filename. |
| `--help`, `-h` | no | Print usage and exit. |

## Output

```md
# Dataset Card: data

## Summary

- Source: `data.jsonl`
- Records parsed: 2
- Malformed or non-object lines: 0
...
```

The generated card includes label counts, label share, text length bounds, mean length, duplicate text count, and missing-field counts.

## Exit codes

| Code | Meaning |
| ---: | --- |
| 0 | Card written, or help printed. |
| 2 | Invalid arguments, unreadable input, or write failure. |

Malformed JSONL lines are skipped and counted in the card; they do not fail the run.

## Tests

```sh
npm test
```

Tests use `node:test` and temporary JSONL fixtures.
