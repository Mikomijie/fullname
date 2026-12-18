"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { takeFile } from "../../lib/handoff";
import { MAX_MB, readNotes } from "../../lib/read";
import { SAMPLES } from "../../lib/sample";
import { saveNotes, sections } from "../../lib/store";
import type { Chapter } from "../../lib/types";
import Screen from "../notes/Screen";
import PastPapers from "./PastPapers";

type Found = { id: string; key: string; name: string; pageCount: number; chapters: Chapter[] };

const STEPS = [
  ["We read your pages", "Only what is in your notes is used."],
  ["You learn a chapter", "One idea at a time, with the page it came from."],
  ["Then you write it", "Your answer is marked point by point."],
];

export default function AddNotes() {
  const [found, setFound] = useState<Found | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [all, setAll] = useState(false);
  const [seen, setSeen] = useState(true);
  useEffect(() => { try { setSeen(localStorage.getItem("fm:how") === "1"); } catch {} }, []);

  async function upload(pdf: File) {
    setBusy(true);
    setFound(null);
    setMessage("Reading your PDF...");
    try {
      const body = await readNotes(pdf);
      const id = saveNotes(pdf, body.pageCount, body.chapters);
      setFound({ id, key: `${pdf.name}:${pdf.size}`, name: pdf.name.replace(/\.pdf$/i, ""), pageCount: body.pageCount, chapters: body.chapters });
      setMessage("");
    } catch (e) {
      setMessage((e as Error).message);
    }
    setBusy(false);
  }

  async function ready(file: string) {
    setBusy(true);
    setMessage("Opening the sample notes...");
    try {
      const res = await fetch(`/sample/${file}`);
      if (!res.ok) throw new Error();
      await upload(new File([await res.blob()], file, { type: "application/pdf" }));
    } catch {
      setMessage("The sample did not open. Try again.");
      setBusy(false);
    }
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
  const skipped = found ? found.chapters[0].fromPage - 1 : 0;

  return (
    <Screen>
      <div>
        <h1 className="title">Add your notes</h1>
        <p className="study-hint">We split them into chapters and teach you one at a time.</p>
      </div>

      {!found && !seen && (
        <section className="how-note" aria-label="How this works">
          <b>How this works</b>
          <p>Your PDF is read on this device and is never uploaded. Only short pieces of your notes go to an AI to write the lesson and the questions. Photos of past papers are read the same way and are not kept.</p>
          <button type="button" className="study-link" onClick={() => { setSeen(true); try { localStorage.setItem("fm:how", "1"); } catch {} }}>Got it</button>
        </section>
      )}

      {found ? (
        <>
          <section className="rd-hero">
            <small>Your notes are ready</small>
            <h2 role="status">{found.name}</h2>
            <p>
              {found.chapters.length === 1 ? "1 chapter" : `${found.chapters.length} chapters`}, {parts.length === 1 ? "1 short chunk" : `${parts.length} short chunks`}.
              {skipped > 0 && ` We skipped the first ${skipped === 1 ? "page" : `${skipped} pages`} (cover and contents).`}
            </p>
            <div className="rd-links">
              <Link href={`/notes/${found.id}/${parts[0].chunk.id}`} className="btn gold">Start chapter 1</Link>
              <button type="button" className="study-link" onClick={() => setFound(null)}>Choose another file</button>
            </div>
          </section>
          <section className="study-card"><PastPapers storageKey={`fm:past:${found.key}`} /></section>
          <section className="study-card">
            <div className="rd-head">
              <h2>Or begin at a chapter</h2>
              {found.chapters.length > 5 && <button type="button" className="study-link" onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${found.chapters.length} chapters`}</button>}
            </div>
            <ol className="rd-rows">
              {found.chapters.slice(0, all ? found.chapters.length : 5).map((c, i) => (
                <li key={c.id}>
                  <Link href={`/notes/${found.id}/${c.chunks[0].id}`}>
                    <i aria-hidden="true">{i + 1}</i>
                    <span>{c.title.replace(/^(chapter\s+)?\d+[.:]?\s+/i, "")}<small>{c.chunks.length === 1 ? "1 chunk" : `${c.chunks.length} chunks`}</small></span>
                    <em>Start</em>
                  </Link>
                </li>
              ))}
            </ol>
            <Link href={`/notes/${found.id}`} className="study-link">See all chapters</Link>
          </section>
        </>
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
          <span className="study-hint">A typed PDF, up to {MAX_MB} MB</span>
          <label className="btn dark">
            Choose a PDF
            <input type="file" accept="application/pdf" disabled={busy} onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
          </label>
          {SAMPLES.map((s) => (
            <button key={s.file} type="button" className="study-link" disabled={busy} onClick={() => ready(s.file)}>Try ready-made notes: {s.label}</button>
          ))}
          <button type="button" className="study-link" disabled={busy} onClick={sample}>Try it with sample biology notes</button>
        </section>
      )}

      <p role="status">{message}</p>

      {!found && <ol className="how">
        {STEPS.map(([title, text], i) => (
          <li key={title}>
            <i>{i + 1}</i>
            <div><b>{title}</b><span>{text}</span></div>
          </li>
        ))}
      </ol>}
    </Screen>
  );
}
