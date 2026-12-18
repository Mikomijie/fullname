import { readySample } from "./sample";
import type { Notes } from "./store";
import type { Question } from "./types";

export type ExamQuestion = Question & { chunk: string };

/** Every question already written for these notes (or one chapter of them). No AI is called. */
export async function questionPool(notes: Notes, chapterId?: string): Promise<ExamQuestion[]> {
  const chapters = notes.chapters.filter((c) => !chapterId || c.id === chapterId);
  const ready = await readySample(notes.key);
  const out: ExamQuestion[] = [];
  for (const chunk of chapters.flatMap((c) => c.chunks)) {
    let found: Question[] = [];
    try {
      // Saved questions for this chunk. The last part of the key is how long the pasted past papers were.
      const prefix = `fm:q5:${notes.key}:${chunk.id}:`;
      let best = -1;
      for (const k of Object.keys(localStorage)) {
        if (!k.startsWith(prefix)) continue;
        const n = Number(k.slice(prefix.length)) || 0;
        if (n > best) { best = n; found = JSON.parse(localStorage.getItem(k) ?? "[]"); }
      }
    } catch {}
    if (!found.length) found = ready?.questions[chunk.id] ?? [];
    out.push(...found.map((q) => ({ ...q, chunk: chunk.id })));
  }
  return out;
}

/** n questions picked at random, in a fresh order. */
export function draw<T>(list: T[], n: number): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
}
