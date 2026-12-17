// Reads a PDF and writes questions for its first section.
import { readFile } from "node:fs/promises";
import { toChapters } from "../lib/chunk.ts";
import { generateQuestions } from "../lib/generate.ts";
import { readPages } from "../lib/pdf.ts";

const file = process.argv[2];
if (!file) throw new Error("Give the path to a PDF.");

const chapters = toChapters(await readPages(new Uint8Array(await readFile(file))));
console.log(`${chapters.length} sections. Using: ${chapters[0].title}\n`);

for (const q of await generateQuestions(chapters[0].chunks[0])) {
  console.log(q.question);
  for (const p of q.points) console.log(`  - ${p.point}\n    page ${p.page}: "${p.quote}"`);
  console.log();
}
