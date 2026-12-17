"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { takeFile } from "../../lib/handoff";
import Practice from "./Practice";
import type { Chapter, Chunk, Question } from "../../lib/types";

export default function Try() {
  const [file, setFile] = useState("");
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [picked, setPicked] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function send(url: string, init: RequestInit) {
    const res = await fetch(url, { method: "POST", ...init });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error || "Something went wrong. Try again.");
    return body;
  }

  async function upload(pdf: File) {
    setBusy(true);
    setMessage("Reading your PDF...");
    setChapters([]);
    setQuestions([]);
    setPicked("");
    try {
      const form = new FormData();
      form.set("file", pdf);
      const body = await send("/api/upload", { body: form });
      setFile(`${pdf.name}:${pdf.size}`);
      setChapters(body.chapters);
      setMessage(`${body.pageCount} pages. Pick a section.`);
    } catch (e) {
      setMessage((e as Error).message);
    }
    setBusy(false);
  }

  // A PDF picked on the welcome screen is read straight away.
  useEffect(() => {
    const pdf = takeFile();
    if (pdf) upload(pdf);
  }, []);

  async function open(chunk: Chunk) {
    setPicked(chunk.id);
    setQuestions([]);
    // Saved questions are reused, so the daily AI limit lasts longer.
    const key = `fm:q:${file}:${chunk.id}`;
    try {
      const saved = localStorage.getItem(key);
      if (saved) {
        setQuestions(JSON.parse(saved));
        return setMessage("");
      }
    } catch {}
    setBusy(true);
    setMessage("Writing questions from your notes...");
    try {
      const body = await send("/api/questions", { headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chunk }) });
      setQuestions(body.questions);
      setMessage("");
      try { localStorage.setItem(key, JSON.stringify(body.questions)); } catch {}
    } catch (e) {
      setMessage((e as Error).message);
    }
    setBusy(false);
  }

  return (
    <div className="study">
      <header><Link href="/" className="brand">full marks</Link></header>
      <main>
        {questions.length > 0 ? (
          <>
            <button type="button" className="study-link study-back" onClick={() => setQuestions([])}>Back to sections</button>
            <Practice key={picked} questions={questions} />
          </>
        ) : (
          <>
            <section className="study-card">
              <h1>Add your notes</h1>
              <p>A typed PDF, up to 4 MB.</p>
              <label className="btn dark">
                Choose a PDF
                <input type="file" accept="application/pdf" disabled={busy} onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
              </label>
            </section>

            {/* The message sits above the list so it is never missed. */}
            <p role="status">{message}</p>

            {chapters.length > 0 && (
              <div className="study-sections">
                {chapters.flatMap((c) =>
                  c.chunks.map((chunk, i) => (
                    <button key={chunk.id} type="button" disabled={busy} aria-pressed={picked === chunk.id} onClick={() => open(chunk)}>
                      <b>{c.title}{c.chunks.length > 1 ? `, part ${i + 1}` : ""}</b>
                      <span>{chunk.pages[0].page === chunk.pages[chunk.pages.length - 1].page ? `Page ${chunk.pages[0].page}` : `Pages ${chunk.pages[0].page} to ${chunk.pages[chunk.pages.length - 1].page}`}</span>
                    </button>
                  ))
                )}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
