import type { Page } from "./types";

export type Cut = { page: number; text: string };

const MIN = 350;
const MAX = 800;
const BULLET = /^([\u2022\u25cf\u25aa\u25e6\u2023*-]|\d{1,2}[.)]|[a-z][.)])\s+/;

/** Cuts a chunk into short passages, in order. Every line lands in exactly one of them. */
export function toPassages(pages: Page[]): Cut[] {
  const out: Cut[] = [];
  for (const { page, text } of pages) {
    // PDF lines often break mid-sentence, so join them unless the line clearly ended.
    const blocks: string[] = [];
    let before = "";
    for (const line of text.split("\n").map((l) => l.trim()).filter(Boolean)) {
      const fresh = !blocks.length || BULLET.test(line) || /[.!?:]$/.test(before) || (before.length < 45 && /^[A-Z]/.test(line));
      if (fresh) blocks.push(line);
      else blocks[blocks.length - 1] += ` ${line}`;
      before = line;
    }
    let current = "";
    const flush = () => {
      if (current) out.push({ page, text: current });
      current = "";
    };
    for (const block of blocks) {
      // A very long paragraph is split between sentences.
      for (const part of block.length > MAX ? block.split(/(?<=[.!?])\s+/) : [block]) {
        if (current.length >= MIN && current.length + part.length > MAX) flush();
        current += (current ? "\n" : "") + part;
      }
    }
    // A short tail stays with the passage before it on the same page.
    const last = out[out.length - 1];
    if (current.length < 120 && last?.page === page) last.text += `\n${current}`;
    else flush();
  }
  return out;
}
