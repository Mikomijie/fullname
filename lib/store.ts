"use client";
import { useEffect, useState } from "react";
import type { Chapter, Chunk } from "./types";

export type Notes = { id: string; key: string; name: string; pageCount: number; chapters: Chapter[] };
export type Section = { chunk: Chunk; title: string; pages: string };

// Kept in the browser for now. The database replaces this file later.
const memory = new Map<string, Notes>();

export function saveNotes(file: File, pageCount: number, chapters: Chapter[]): string {
  const id = `${file.name.replace(/[^a-z0-9]/gi, "").slice(0, 20).toLowerCase()}-${file.size}`;
  const notes = { id, key: `${file.name}:${file.size}`, name: file.name.replace(/\.pdf$/i, ""), pageCount, chapters };
  memory.set(id, notes);
  try { localStorage.setItem(`fm:notes2:${id}`, JSON.stringify(notes)); } catch {}
  return id;
}

/** undefined while loading, null when there is nothing saved under this id. */
export function useNotes(id: string): Notes | null | undefined {
  const [notes, setNotes] = useState<Notes | null | undefined>(undefined);
  useEffect(() => {
    let found = memory.get(id) ?? null;
    try { found = found ?? JSON.parse(localStorage.getItem(`fm:notes2:${id}`) ?? "null"); } catch {}
    setNotes(found);
  }, [id]);
  return notes;
}

export function sections(notes: Notes): Section[] {
  return notes.chapters.flatMap((c) =>
    c.chunks.map((chunk, i) => {
      const from = chunk.pages[0].page;
      const to = chunk.pages[chunk.pages.length - 1].page;
      return {
        chunk,
        title: (chunk.title && !c.title.startsWith(chunk.title) ? chunk.title : "") || (c.chunks.length > 1 ? `${c.title}, part ${i + 1}` : c.title),
        pages: from === to ? `Page ${from}` : `Pages ${from} to ${to}`,
      };
    }),
  );
}

export function useSavedNotes(): Notes[] | undefined {
  const [list, setList] = useState<Notes[]>();
  useEffect(() => {
    const found = new Map(memory);
    try {
      for (const k of Object.keys(localStorage)) {
        if (!k.startsWith("fm:notes2:")) continue;
        const notes: Notes = JSON.parse(localStorage.getItem(k)!);
        found.set(notes.id, notes);
      }
    } catch {}
    setList([...found.values()]);
  }, []);
  return list;
}


export type Progress = "new" | "started" | "done";

export function getProgress(key: string, chunkId: string): Progress {
  try { return (localStorage.getItem(`fm:p:${key}:${chunkId}`) as Progress) || "new"; } catch { return "new"; }
}

export function setProgress(key: string, chunkId: string, to: Progress) {
  if (getProgress(key, chunkId) === "done") return;
  try { localStorage.setItem(`fm:p:${key}:${chunkId}`, to); } catch {}
}

