import type { Chapter, Chunk, Page } from "./types";

// A chunk is one short sitting: about a page of text.
const MIN_CHARS = 1200;
const MAX_CHARS = 3000;
const HEADING = /^(chapter|unit|topic|module)\s+(\d+|[ivxl]+)\b[^\n]{0,80}$/i;

const FRONT = /^(preface|contents|table of contents|syllabus|foreword|acknowledge?ments?|dedication)\b/i;

/** A real title is words. Headings made of symbols, sums or half a sentence are not. */
function isTitle(t: string): boolean {
  if (!/^[A-Z0-9]/.test(t) || /^(chapter|unit|section|module|topic)\s*:?$/i.test(t) || /[.,;=+%]$/.test(t)) return false;
  if (/[^\x20-\x7e\u2013\u2014\u2018\u2019]|[%=+<>|\\^~]/.test(t)) return false;
  const letters = t.replace(/[^a-z]/gi, "").length;
  if (letters < t.replace(/\s/g, "").length * 0.6) return false;
  return t.split(/\s+/).length <= 11 && /\b(?=[a-z]*[aeiouy])[a-z]{3,20}\b/i.test(t);
}

const COVER = /\b(lecture notes|not for sale|professor|prof\.|dr\.|department of|faculty of|university|course code|notes number|all rights reserved|copyright|submitted|prepared by|compiled by)\b/i;

/** A title page is a page or two of names and labels at the very start. Nobody is examined on it. */
function skipCover(pages: Page[]): Page[] {
  let n = 0;
  while (n < 2 && n < pages.length - 3 && pages[n].text.length < 700 && COVER.test(pages[n].text)) n++;
  return pages.slice(n);
}
/** Leaves out the cover, preface, syllabus and contents pages. Nobody is examined on those. */
function skipFront(pages: Page[]): Page[] {
  const early = Math.max(3, Math.ceil(pages.length * 0.2));
  let last = -1;
  pages.slice(0, early).forEach((p, at) => {
    if (p.text.split("\n").slice(0, 4).some((l) => FRONT.test(l.trim()))) last = at;
  });
  if (last < 0) return pages;
  // Where section 1.1 begins is where the book really starts.
  const first = pages.findIndex((p, at) => at > last && /^1\.1\b/m.test(p.text));
  let start = first < 0 ? last + 1 : first;
  // Keep the chapter's own opening page, if it sits just before.
  if (first > last + 1 && /^(chapter|unit)\b/im.test(pages[first - 1].text)) start = first - 1;
  return pages.length - start > 0 ? pages.slice(start) : pages;
}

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
    return { ...p, text: kept.join("\n") };
  });
}

function toChunks(chapterId: string, pages: Page[]): Chunk[] {
  const chunks: Chunk[] = [];
  let current: Page[] = [];
  let size = 0;
  let title = "";
  let naming = false;
  const flush = () => {
    if (current.length) chunks.push({ id: `${chapterId}-${chunks.length + 1}`, title, pages: current });
    current = [];
    size = 0;
    title = "";
  };
  for (const p of pages) {
    const heads = new Set(p.heads?.map((h) => h.text));
    for (const raw of p.text.split("\n")) {
      // A new chunk starts at a heading once there is enough to study, or when it gets too long.
      const head = heads.has(raw.trim()) && /[a-z]{3}/i.test(raw);
      if ((head && size >= MIN_CHARS) || size + raw.length > MAX_CHARS) flush();
      if (head && !title) {
        title = raw.trim();
        naming = true;
      } else if (head && naming && /^[a-z]/.test(raw.trim())) {
        title += ` ${raw.trim()}`; // a heading that wrapped onto a second line
      } else naming = false;

      const line = raw.slice(0, MAX_CHARS);
      const last = current[current.length - 1];
      if (last?.page === p.page) last.text += `\n${line}`;
      else current.push({ page: p.page, text: line });
      size += line.length + 1;
    }
  }
  flush();
  // A few leftover lines are not worth a lesson of their own, so they join the chunk before.
  for (let i = chunks.length - 1; i > 0; i--) {
    if (chunks[i].pages.reduce((n, p) => n + p.text.length, 0) >= 500) continue;
    chunks[i - 1].pages.push(...chunks[i].pages);
    chunks.splice(i, 1);
  }
  // Large text that reads like part of a sentence is not a title.
  for (const c of chunks) {
    const t = (c.title ?? "").replace(/:$/, "");
    c.title = isTitle(t) ? t : "";
  }
  return chunks;
}

/** Pages whose largest heading is at least this many times the ordinary text size. */
function headingsBySize(pages: Page[], least: number): { at: number; title: string }[] {
  return pages.flatMap((p, at) => {
    const top = Math.max(0, ...(p.heads ?? []).map((h) => h.ratio));
    if (top < least) return [];
    const title = p.heads!.filter((h) => h.ratio === top).slice(0, 3).map((h) => h.text).join(" ").slice(0, 70);
    return isTitle(title) ? [{ at, title }] : [];
  });
}

export function toChapters(raw: Page[]): Chapter[] {
  const all = stripRepeats(raw).filter((p) => p.text.length > 0);
  if (all.reduce((n, p) => n + p.text.length, 0) < 200) {
    throw new Error("No selectable text found. Scanned PDFs are not supported yet.");
  }
  const pages = skipFront(skipCover(all));
  // A chapter starts where a heading sits near the top of a page. A contents page
  // lists several headings at once, so it is skipped.
  let starts: { at: number; title: string }[] = [];
  pages.forEach((p, at) => {
    const lines = p.text.split("\n").map((l) => l.trim());
    if (lines.filter((l) => HEADING.test(l)).length > 2) return;
    const i = lines.slice(0, 5).findIndex((l) => HEADING.test(l));
    if (i < 0) return;
    const next = lines[i + 1] && lines[i + 1].length < 60 && !/[.:,]$/.test(lines[i + 1]) ? lines[i + 1] : "";
    const title = /^\w+\s+\w+$/.test(lines[i]) && next ? `${lines[i]}: ${next}` : lines[i];
    starts.push({ at, title });
  });

  // Notes that do not say "Chapter" still set their titles in bigger letters.
  if (starts.length < 2) starts = headingsBySize(pages, 2.4);
  if (starts.length < 2) starts = headingsBySize(pages, 1.4);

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
  const length = (list: Page[]) => list.reduce((n, p) => n + p.text.length, 0);
  // Second check for front pages: nothing called preface or contents is a chapter,
  // and a little text sitting before chapter 1 is the cover and its friends.
  const one = parts.findIndex((p) => /^(chapter\s+|unit\s+)?1(?![.\d])/i.test(p.title));
  const whole = parts.reduce((n, p) => n + length(p.pages), 0);
  if (one > 0 && parts.slice(0, one).reduce((n, p) => n + length(p.pages), 0) < whole * 0.15) parts.splice(0, one);
  for (let i = parts.length - 1; i >= 0; i--) if (parts.length > 1 && FRONT.test(parts[i].title)) parts.splice(i, 1);
  if (parts.length > 1 && length(parts[0].pages) < 500) {
    const cover = parts.shift()!;
    parts[0].pages = [...cover.pages.map((p) => ({ ...p, heads: [] })), ...parts[0].pages];
  }
  return parts.map((part, i) => ({
    id: `c${i + 1}`,
    title: part.title,
    fromPage: part.pages[0].page,
    toPage: part.pages[part.pages.length - 1].page,
    chunks: toChunks(`c${i + 1}`, part.pages),
  }));
}


