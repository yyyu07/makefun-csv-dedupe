#!/usr/bin/env node
// Fastest CSV Dedupe Sprint in Node
// Reads /input/<id>.in, writes deduplicated CSV to /output/<id>.out.
// Header printed once unchanged; exact duplicate data rows removed,
// keeping first occurrence in original order; rows compared as whole
// lines; a single trailing empty line is ignored; every output line
// ends with a newline. CRLF is normalized to LF. Empty input -> empty output.
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

function dedupe(text) {
  if (!text) return '';
  const normalized = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = normalized.split('\n');
  // A final newline terminates the last line; it is not an extra row.
  if (lines[lines.length - 1] === '') lines.pop();
  // Ignore a single trailing empty line, if present.
  if (lines.length > 1 && lines[lines.length - 1] === '') lines.pop();
  if (lines.length === 0) return '';

  const seen = new Set();
  const out = [lines[0]]; // header, once, unchanged
  for (let i = 1; i < lines.length; i++) {
    const row = lines[i];
    // One Set operation per row: size grows only on first occurrence.
    const before = seen.size;
    seen.add(row);
    if (seen.size !== before) out.push(row);
  }
  return out.join('\n') + '\n';
}

function processFile(inPath, outPath) {
  const result = dedupe(readFileSync(inPath, 'utf8'));
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, result, 'utf8');
}

function main() {
  const arg = process.argv[2];
  if (arg) {
    let inPath, outPath;
    if (arg.includes('/') || arg.endsWith('.in')) {
      inPath = arg;
      const id = basename(arg).replace(/\.in$/, '');
      outPath = process.argv[3] || `/output/${id}.out`;
    } else {
      inPath = `/input/${arg}.in`;
      outPath = process.argv[3] || `/output/${arg}.out`;
    }
    processFile(inPath, outPath);
    return;
  }

  let files = [];
  try {
    if (existsSync('/input')) {
      files = readdirSync('/input').filter((f) => f.endsWith('.in')).sort();
    }
  } catch {
    files = [];
  }

  if (files.length > 0) {
    for (const f of files) {
      processFile(join('/input', f), `/output/${f.slice(0, -3)}.out`);
    }
    return;
  }

  // No input files: stdin -> stdout.
  process.stdout.write(dedupe(readFileSync(0, 'utf8')));
}

main();
