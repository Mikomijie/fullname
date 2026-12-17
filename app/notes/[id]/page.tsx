"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { getProgress, sections, useNotes } from "../../../lib/store";
import Screen, { Missing } from "../Screen";

const LABEL = { new: "Start", started: "Carry on", done: "Done" };

// The chapters of one set of notes, each with its chunks.
export default function Chapters() {
  const { id } = useParams<{ id: string }>();
  const notes = useNotes(id);

  if (notes === undefined) return <Screen><p role="status">Opening your notes...</p></Screen>;
  if (notes === null) return <Screen><Missing /></Screen>;

  const all = sections(notes);
  const done = all.filter((s) => getProgress(notes.key, s.chunk.id) === "done").length;
  // Only the chapter the student is up to starts open.
  const upTo = all.find((s) => getProgress(notes.key, s.chunk.id) !== "done");
  const next = notes.chapters.find((c) => c.chunks.some((chunk) => chunk.id === upTo?.chunk.id))?.id;

  return (
    <Screen>
      <div>
        <h1 className="title">{notes.name}</h1>
        <p className="study-hint">{done} of {all.length} chunks done</p>
      </div>
      <progress className="meter" max={all.length} value={done} aria-label="Chunks done" />
      {notes.chapters.map((c) => {
        const inside = all.filter((s) => c.chunks.some((chunk) => chunk.id === s.chunk.id));
        const finished = inside.filter((s) => getProgress(notes.key, s.chunk.id) === "done").length;
        return (
          <details key={c.id} className="chapter" open={c.id === next}>
            <summary>
              <b>{c.title}</b>
              <span>{finished} of {inside.length} done</span>
            </summary>
            <div className="study-sections">
              {inside.map((s) => {
                const state = getProgress(notes.key, s.chunk.id);
                return (
                  <Link key={s.chunk.id} href={`/notes/${id}/${s.chunk.id}`} className={state}>
                    <b>{s.title}</b>
                    <span>{s.pages}</span>
                    <em>{LABEL[state]}</em>
                  </Link>
                );
              })}
            </div>
          </details>
        );
      })}
    </Screen>
  );
}
