// Writes the lessons and questions for a PDF ahead of time, so a sample opens at once with no AI wait.
// Run it on your own computer (it uses your key from .env.local):
//   npx tsx scripts/pregen.mts public/sample/csc-101-notes.pdf
// It saves after every chunk and carries on where it stopped if you run it again.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { basename } from "node:path";

for (const line of existsSync(".env.local") ? readFileSync(".env.local", "utf8").split(/\r?\n/) : []) {
  const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}

const { readPages } = await import("../lib/pdf");
const { toChapters } = await import("../lib/chunk");
const { teachChunk } = await import("../lib/teach");
const { generateQuestions } = await import("../lib/generate");
const { AiError } = await import("../lib/llm");

const path = process.argv[2];
if (!path) throw new Error("Usage: npx tsx scripts/pregen.mts public/sample/<file>.pdf");
const out = path.replace(/\.pdf$/i, ".json");
const sleep = (s: number) => new Promise((r) => setTimeout(r, s * 1000));

const bytes = readFileSync(path);
const pages = await readPages(new Uint8Array(bytes));
const chunks = toChapters(pages).flatMap((c) => c.chunks);
const saved = existsSync(out) ? JSON.parse(readFileSync(out, "utf8")) : {};
const data = { key: `${basename(path)}:${bytes.length}`, lessons: saved.lessons ?? {}, questions: saved.questions ?? {} };
console.log(`${chunks.length} chunks. Saving to ${out}`);

// Waits and tries again when the AI is only busy for a minute.
async function patient<T>(label: string, run: () => Promise<T>): Promise<T> {
  for (let go = 1; ; go++) {
    try {
      return await run();
    } catch (e) {
      const busy = e instanceof AiError && e.status === 429 && /busy/i.test(e.message);
      if (!busy || go > 8) throw e;
      console.log(`  ${label}: busy, waiting 50 seconds (try ${go})`);
      await sleep(50);
    }
  }
}

for (const [i, chunk] of chunks.entries()) {
  try {
    if (!data.lessons[chunk.id]) {
      console.log(`[${i + 1}/${chunks.length}] lesson ${chunk.id}`);
      data.lessons[chunk.id] = await patient("lesson", () => teachChunk(chunk));
      writeFileSync(out, JSON.stringify(data));
      await sleep(20);
    }
    if (!data.questions[chunk.id]) {
      console.log(`[${i + 1}/${chunks.length}] questions ${chunk.id}`);
      data.questions[chunk.id] = await patient("questions", () => generateQuestions(chunk));
      writeFileSync(out, JSON.stringify(data));
      await sleep(20);
    }
  } catch (e) {
    console.log(`Stopped: ${(e as Error).message}`);
    console.log("Saved so far. Run the same command again later to carry on.");
    process.exit(1);
  }
}
console.log(`Done. ${Object.keys(data.lessons).length} lessons, ${Object.keys(data.questions).length} question sets.`);
