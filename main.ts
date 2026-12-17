// CSV deduplicator (TypeScript entrypoint; plain JS syntax so Node's
// type-stripping can run it directly).
//
// Behaviour:
//   - Reads /input/<id>.in and writes /output/<id>.out
//   - First line (header) is emitted once, unchanged
//   - Exact duplicate data rows are removed, keeping the first
//     occurrence in original order; rows compared as whole lines
//   - CRLF (and stray CR) normalised to LF
//   - A single trailing empty line is ignored
//   - Every output line is newline-terminated
//   - Empty input produces empty output
//
// Usage:
//   node main.ts                 -> every /input/*.in -> /output/<id>.out
//   node main.ts <id>            -> /input/<id>.in -> /output/<id>.out
//   node main.ts <in> <out>      -> explicit input/output paths
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";
import { dirname, basename } from "node:path";

function dedupeCsv(content) {
  if (!content) return "";

  // Normalise CRLF first, then any stray CR, in a single pass.
  const lines = content.replace(/\r\n|\r/g, "\n").split("\n");

  // A final newline terminates the last line rather than adding a row.
  if (lines.length > 0 && lines[lines.length - 1] === "") lines.pop();
  // Ignore one trailing empty line if there is one.
  if (lines.length > 1 && lines[lines.length - 1] === "") lines.pop();
  if (lines.length === 0) return "";

  const header = lines[0];
  const seen = new Set();
  const kept = [header];

  for (let i = 1; i < lines.length; i += 1) {
    const row = lines[i];
    if (!seen.has(row)) {
      seen.add(row);
      kept.push(row);
    }
  }

  return kept.join("\n") + "\n";
}

function processFile(inPath, outPath) {
  const content = readFileSync(inPath, "utf8");
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, dedupeCsv(content), "utf8");
}

function main(argv) {
  if (argv.length >= 2) {
    processFile(argv[0], argv[1]);
    return;
  }

  if (argv.length === 1) {
    const arg = argv[0];
    if (arg.endsWith(".in") || arg.includes("/")) {
      const id = basename(arg).replace(/\.in$/, "");
      processFile(arg, "/output/" + id + ".out");
    } else {
      processFile("/input/" + arg + ".in", "/output/" + arg + ".out");
    }
    return;
  }

  let names = [];
  try {
    names = readdirSync("/input").filter((name) => name.endsWith(".in")).sort();
  } catch {
    names = [];
  }
  for (const name of names) {
    const id = name.slice(0, -".in".length);
    processFile("/input/" + name, "/output/" + id + ".out");
  }
}

main(process.argv.slice(2));
