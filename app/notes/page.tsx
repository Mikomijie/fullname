"use client";
import Link from "next/link";
import { useSavedNotes } from "../../lib/store";
import Screen from "./Screen";

export default function YourNotes() {
  const list = useSavedNotes();
  return (
    <Screen>
      <h1 className="title">Your notes</h1>
      {list === undefined ? (
        <p role="status">Opening your notes...</p>
      ) : list.length === 0 ? (
        <section className="study-card">
          <h2>Nothing saved yet</h2>
          <Link href="/try" className="btn dark">Add your first notes</Link>
        </section>
      ) : (
        <div className="study-sections">
          {list.map((n) => (
            <Link key={n.id} href={`/notes/${n.id}`}>
              <b>{n.name}</b>
              <span>{n.pageCount} pages</span>
            </Link>
          ))}
        </div>
      )}
    </Screen>
  );
}
