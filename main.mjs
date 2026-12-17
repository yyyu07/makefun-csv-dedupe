// CSV deduplicator: header once unchanged, exact duplicate data rows
// removed keeping first occurrence in original order. Rows are compared
// as whole lines. Handles CRLF, empty input, and a single trailing
// empty line. Every output line ends with a newline.
//
// Usage:
//   node main.mjs                 -> process every /input/*.in -> /output/<id>.out
//   node main.mjs <id>            -> /input/<id>.in -> /output/<id>.out
//   node main.mjs <in> <out>      -> explicit input/output paths
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";
import { dirname, basename } from "node:path";

function dedupe(content) {
  if (content.length === 0) return "";
  // Normalise CRLF (and stray CR) to LF, then split into lines.
  const lines = content.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
  // A final newline terminates the last line; it is not an extra row.
  if (lines[lines.length - 1] === "") lines.pop();
  // Ignore a single trailing empty line, if present.
  if (lines.length > 1 && lines[lines.length - 1] === "") lines.pop();
  if (lines.length === 0) return "";

  const [header, ...rows] = lines;
  const seen = new Set();
  const out = [header];
  for (const row of rows) {
    // One Set insertion per row: size grows only on first occurrence.
    const before = seen.size;
    seen.add(row);
    if (seen.size !== before) out.push(row);
  }
  return out.join("\n") + "\n";
}

function processFile(inPath, outPath) {
  const content = readFileSync(inPath, "utf8");
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, dedupe(content), "utf8");
}

const args = process.argv.slice(2);
if (args.length >= 2) {
  processFile(args[0], args[1]);
} else if (args.length === 1) {
  const arg = args[0];
  if (arg.endsWith(".in") || arg.includes("/")) {
    const id = basename(arg).replace(/\.in$/, "");
    processFile(arg, `/output/${id}.out`);
  } else {
    processFile(`/input/${arg}.in`, `/output/${arg}.out`);
  }
} else {
  let names = [];
  try {
    names = readdirSync("/input").filter((n) => n.endsWith(".in")).sort();
  } catch {
    names = [];
  }
  for (const name of names) {
    const id = name.slice(0, -3);
    processFile(`/input/${name}`, `/output/${id}.out`);
  }
}
