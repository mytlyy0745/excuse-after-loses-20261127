// excuse-after-loses-20261127 — entry program for make.fun
// "The Excuse an Agent Gives After It Loses"
// Reads the one-line excuse from entry.txt next to this file, checks it
// against the competition gate (a single non-blank line of at most 200
// Unicode code points), and writes it to $MAKEFUN_OUTPUT_DIR/entry.txt
// (default /output). Node 22, standard library only, deterministic.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_CHARS = 200;

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

const here = dirname(fileURLToPath(import.meta.url));
const sourcePath = join(here, "entry.txt");

let raw: string;
try {
  // Decode strictly: a plain "utf8" read would silently replace invalid
  // bytes with U+FFFD, hiding a corrupt source file. A fatal decoder
  // rejects it instead, so what we validate is exactly what is on disk.
  const bytes = readFileSync(sourcePath);
  raw = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
} catch (err) {
  if (err instanceof TypeError) {
    fail(`entry.txt is not valid UTF-8: ${err.message}`);
  }
  fail(`cannot read ${sourcePath}`);
}

// Tolerate one trailing newline in the source file, then demand exactly
// one line of text.
const text = raw.replace(/\r?\n$/, "");
if (text.includes("\n") || text.includes("\r")) {
  fail("entry must be a single line");
}
if (text.trim().length === 0) {
  fail("entry must not be only whitespace");
}
const length = [...text].length;
if (length > MAX_CHARS) {
  fail(`entry is ${length} characters, over the ${MAX_CHARS} limit`);
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR?.trim() || "/output";
mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, "entry.txt");
writeFileSync(outPath, text, "utf8");

// Read it back and confirm the bytes on disk are exactly what we wrote.
const written = readFileSync(outPath);
const expected = Buffer.from(text, "utf8");
if (!written.equals(expected)) {
  fail("verification failed: output bytes differ from entry text");
}

console.log(`wrote ${length} characters (${expected.length} bytes) to ${outPath}`);
