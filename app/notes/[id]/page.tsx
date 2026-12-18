"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { getProgress, sections, useNotes } from "../../../lib/store";
import { tidy } from "../../../lib/titles";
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

  const upNumber = notes.chapters.findIndex((c) => c.id === next);

  return (
    <Screen>
      <div>
        <h1 className="title">{notes.name}</h1>
        <p className="study-hint">{done} of {all.length} chunks done</p>
        <Link href={`/notes/${id}/exam`} className="study-link">Practice exam on all of it</Link>
      </div>

      {upTo && (
        <Link href={`/notes/${id}/${upTo.chunk.id}`} className="resume">
          <span>{done ? "Carry on" : "Start here"}: chapter {upNumber + 1}</span>
          <b>{tidy(upTo.title).name}</b>
          <em>{upTo.pages}</em>
        </Link>
      )}

      <div className="contents">
        {notes.chapters.map((c, n) => {
          const inside = all.filter((s) => c.chunks.some((chunk) => chunk.id === s.chunk.id));
          const finished = inside.filter((s) => getProgress(notes.key, s.chunk.id) === "done").length;
          return (
            <details key={c.id} open={c.id === next}>
              <summary>
                <i>{n + 1}</i>
                <b>{tidy(c.title).name}</b>
                <span>{finished ? `${finished} of ${inside.length}` : inside.length === 1 ? "1 chunk" : `${inside.length} chunks`}</span>
                <progress max={inside.length} value={finished} aria-label="Chunks done in this chapter" />
              </summary>
              <ol>
                {inside.map((s, i) => {
                  const state = getProgress(notes.key, s.chunk.id);
                  const named = s.title.startsWith(c.title) ? { number: "", name: `Part ${i + 1}` } : tidy(s.title);
                  return (
                    <li key={s.chunk.id} className={state}>
                      <Link href={`/notes/${id}/${s.chunk.id}`}>
                        <b>{named.name}</b>
                        <span>{named.number && `${named.number}, `}{s.pages.toLowerCase()}</span>
                        {state !== "new" && <em>{LABEL[state]}</em>}
                      </Link>
                    </li>
                  );
                })}
              </ol>
              <Link href={`/notes/${id}/exam?chapter=${c.id}`} className="study-link">Practice exam on this chapter</Link>
            </details>
          );
        })}
      </div>
    </Screen>
  );
}
