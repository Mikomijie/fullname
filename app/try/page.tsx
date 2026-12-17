"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { takeFile } from "../../lib/handoff";
import { saveNotes, sections } from "../../lib/store";
import type { Chapter } from "../../lib/types";
import Screen from "../notes/Screen";

type Found = { id: string; name: string; pageCount: number; chapters: Chapter[] };

const STEPS = [
  ["We read your pages", "Only what is in your notes is used."],
  ["You learn a chapter", "One idea at a time, with the page it came from."],
  ["Then you write it", "Your answer is marked point by point."],
];

export default function AddNotes() {
  const [found, setFound] = useState<Found | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function upload(pdf: File) {
    setBusy(true);
    setFound(null);
    setMessage("Reading your PDF...");
    try {
      const form = new FormData();
      form.set("file", pdf);
      const res = await fetch("/api/upload", { method: "POST", body: form });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "Something went wrong. Try again.");
      const id = saveNotes(pdf, body.pageCount, body.chapters);
      setFound({ id, name: pdf.name.replace(/\.pdf$/i, ""), pageCount: body.pageCount, chapters: body.chapters });
      setMessage("");
    } catch (e) {
      setMessage((e as Error).message);
    }
    setBusy(false);
  }

  async function sample() {
    setBusy(true);
    setMessage("Opening the sample notes...");
    try {
      const res = await fetch("/biology-notes.pdf");
      if (!res.ok) throw new Error();
      await upload(new File([await res.blob()], "biology-notes.pdf", { type: "application/pdf" }));
    } catch {
      setMessage("The sample did not open. Try again.");
      setBusy(false);
    }
  }

  // A PDF picked on the welcome screen is read straight away.
  useEffect(() => {
    const pdf = takeFile();
    if (pdf) upload(pdf);
  }, []);

  const parts = found ? sections({ ...found, key: "" }) : [];

  return (
    <Screen>
      <div>
        <h1 className="title">Add your notes</h1>
        <p className="study-hint">We split them into chapters and teach you one at a time.</p>
      </div>

      {found ? (
        <section className="study-card">
          <h2 role="status">{parts.length === 1 ? "1 part" : `${parts.length} parts`} found in {found.name}</h2>
          <ol className="found">{parts.map((s) => <li key={s.chunk.id}>{s.title}</li>)}</ol>
          <div className="study-actions">
            <Link href={`/notes/${found.id}/${parts[0].chunk.id}`} className="btn gold">Start learning</Link>
            <button type="button" className="study-link" onClick={() => setFound(null)}>Choose another file</button>
          </div>
        </section>
      ) : (
        <section
          className="drop"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (!busy && e.dataTransfer.files[0]) upload(e.dataTransfer.files[0]);
          }}
        >
          <span className="drop-icon">
            <svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 16V4m-5 5l5-5 5 5M4 20h16" /></svg>
          </span>
          <b>Drop your PDF here</b>
          <span className="study-hint">A typed PDF, up to 4 MB</span>
          <label className="btn dark">
            Choose a PDF
            <input type="file" accept="application/pdf" disabled={busy} onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
          </label>
          <button type="button" className="study-link" disabled={busy} onClick={sample}>Try it with sample biology notes</button>
        </section>
      )}

      <p role="status">{message}</p>

      <ol className="how">
        {STEPS.map(([title, text], i) => (
          <li key={title}>
            <i>{i + 1}</i>
            <div><b>{title}</b><span>{text}</span></div>
          </li>
        ))}
      </ol>
    </Screen>
  );
}
