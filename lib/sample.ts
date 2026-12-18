import type { Lesson, Question } from "./types";

// Ready-made notes. Their lessons and questions were written ahead of time (scripts/pregen.mts),
// so they open at once and use none of the daily AI allowance.
export const SAMPLES = [
  { file: "csc-101-notes.pdf", label: "Introduction to Computer Science (CSC 101)" },
];

type Ready = { lessons: Record<string, Lesson>; questions: Record<string, Question[]> };
const loading = new Map<string, Promise<Ready | null>>();

/** The saved lessons and questions for these notes, or null when they are not a sample. */
export function readySample(key: string): Promise<Ready | null> {
  const hit = SAMPLES.find((s) => key.startsWith(`${s.file}:`));
  if (!hit) return Promise.resolve(null);
  if (!loading.has(hit.file)) {
    loading.set(hit.file, fetch(`/sample/${hit.file.replace(/\.pdf$/, "")}.json`)
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null));
  }
  return loading.get(hit.file)!;
}
