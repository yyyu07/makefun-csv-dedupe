import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Deduplicate CSV text: keep the header once, then each distinct data
// row at its first occurrence, comparing rows as whole lines.
function dedupe(text) {
  if (text === '') return '';

  const lines = text.split('\n');

  // A final newline terminates the last line; it is not an extra row.
  if (lines[lines.length - 1] === '') lines.pop();
  // Ignore a single trailing empty line, if present.
  if (lines.length > 1 && lines[lines.length - 1] === '') lines.pop();

  const seen = new Set();
  const out = [lines[0]]; // header, unchanged
  for (let i = 1; i < lines.length; i++) {
    const row = lines[i];
    // One Set lookup per row: size grows only for a first occurrence.
    const before = seen.size;
    seen.add(row);
    if (seen.size !== before) out.push(row);
  }
  return out.join('\n') + '\n';
}

const inputDir = '/input';
const files = existsSync(inputDir)
  ? readdirSync(inputDir).filter((name) => name.endsWith('.in'))
  : [];

if (files.length === 0) {
  // Self-test mode: stdin -> stdout.
  process.stdout.write(dedupe(readFileSync(0, 'utf8')));
} else {
  mkdirSync('/output', { recursive: true });
  for (const name of files) {
    const text = readFileSync(join(inputDir, name), 'utf8');
    writeFileSync(join('/output', name.slice(0, -3) + '.out'), dedupe(text));
  }
}
