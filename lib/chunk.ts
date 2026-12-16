import type { Chapter, Chunk, Page } from "./types";

// About 2,000 tokens a chunk, so one request fits under small free-tier limits.
const MAX_CHARS = 8000;
const HEADING = /^(chapter|unit|topic|module)\s+(\d+|[ivxl]+)\b[^\n]{0,80}$/i;

/** Drops running headers and footers: short lines that repeat on most pages. */
function stripRepeats(pages: Page[]): Page[] {
  if (pages.length < 4) return pages;
  const key = (l: string) => l.trim().toLowerCase().replace(/\d+/g, "#");
  const seen = new Map<string, number>();
  for (const p of pages) {
    const lines = p.text.split("\n");
    for (const l of new Set([...lines.slice(0, 2), ...lines.slice(-2)].map(key))) {
      seen.set(l, (seen.get(l) ?? 0) + 1);
    }
  }
  return pages.map((p) => {
    const lines = p.text.split("\n");
    const kept = lines.filter((l, i) => {
      const edge = i < 2 || i >= lines.length - 2;
      const repeats = (seen.get(key(l)) ?? 0) > pages.length * 0.6;
      return !(edge && repeats && l.length < 80 && !HEADING.test(l.trim()));
    });
    return { page: p.page, text: kept.join("\n") };
  });
}

function toChunks(chapterId: string, pages: Page[]): Chunk[] {
  const chunks: Chunk[] = [];
  let current: Page[] = [];
  let size = 0;
  const flush = () => {
    if (current.length) chunks.push({ id: `${chapterId}-${chunks.length + 1}`, pages: current });
    current = [];
    size = 0;
  };
  for (const p of pages) {
    // A very dense page is split, but every piece keeps its page number.
    for (let at = 0; at < p.text.length; at += MAX_CHARS) {
      const text = p.text.slice(at, at + MAX_CHARS);
      if (size + text.length > MAX_CHARS) flush();
      current.push({ page: p.page, text });
      size += text.length;
    }
  }
  flush();
  return chunks;
}

export function toChapters(raw: Page[]): Chapter[] {
  const pages = stripRepeats(raw).filter((p) => p.text.length > 0);
  if (pages.reduce((n, p) => n + p.text.length, 0) < 200) {
    throw new Error("No selectable text found. Scanned PDFs are not supported yet.");
  }
  // A chapter starts where a heading sits near the top of a page. A contents page
  // lists several headings at once, so it is skipped.
  const starts: { at: number; title: string }[] = [];
  pages.forEach((p, at) => {
    const lines = p.text.split("\n").map((l) => l.trim());
    if (lines.filter((l) => HEADING.test(l)).length > 2) return;
    const i = lines.slice(0, 5).findIndex((l) => HEADING.test(l));
    if (i < 0) return;
    const next = lines[i + 1] && lines[i + 1].length < 60 && !/[.:,]$/.test(lines[i + 1]) ? lines[i + 1] : "";
    const title = /^\w+\s+\w+$/.test(lines[i]) && next ? `${lines[i]}: ${next}` : lines[i];
    starts.push({ at, title });
  });

  const parts: { title: string; pages: Page[] }[] = [];
  if (starts.length >= 2) {
    if (starts[0].at > 0) parts.push({ title: "Introduction", pages: pages.slice(0, starts[0].at) });
    starts.forEach((s, i) => parts.push({ title: s.title, pages: pages.slice(s.at, starts[i + 1]?.at) }));
  } else {
    // No headings found: fall back to sections of 8 pages.
    for (let i = 0; i < pages.length; i += 8) {
      const slice = pages.slice(i, i + 8);
      parts.push({ title: `Pages ${slice[0].page}-${slice[slice.length - 1].page}`, pages: slice });
    }
  }
  return parts.map((part, i) => ({
    id: `c${i + 1}`,
    title: part.title,
    fromPage: part.pages[0].page,
    toPage: part.pages[part.pages.length - 1].page,
    chunks: toChunks(`c${i + 1}`, part.pages),
  }));
}
