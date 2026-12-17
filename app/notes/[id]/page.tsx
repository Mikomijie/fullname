"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { sections, useNotes } from "../../../lib/store";
import Screen, { Missing } from "../Screen";

// The chapters of one set of notes.
export default function Chapters() {
  const { id } = useParams<{ id: string }>();
  const notes = useNotes(id);

  if (notes === undefined) return <Screen><p role="status">Opening your notes...</p></Screen>;
  if (notes === null) return <Screen><Missing /></Screen>;

  return (
    <Screen>
      <Link href="/try" className="study-link study-back">Add other notes</Link>
      <section className="study-card">
        <h1>{notes.name}</h1>
        <p>{notes.pageCount} pages. Start at the top and learn one part at a time.</p>
      </section>
      <div className="study-sections">
        {sections(notes).map((s) => (
          <Link key={s.chunk.id} href={`/notes/${id}/${s.chunk.id}`}>
            <b>{s.title}</b>
            <span>{s.pages}</span>
          </Link>
        ))}
      </div>
    </Screen>
  );
}
