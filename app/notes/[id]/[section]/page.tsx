"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { sections, setProgress, useNotes } from "../../../../lib/store";
import type { Lesson } from "../../../../lib/types";
import Screen, { Missing } from "../../Screen";

// The lesson: every passage of the chunk in order, each with a quick check.
export default function Learn() {
  const { id, section } = useParams<{ id: string; section: string }>();
  const notes = useNotes(id);
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [at, setAt] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const [problem, setProblem] = useState("");
  const [tries, setTries] = useState(0);

  const list = notes ? sections(notes) : [];
  const number = list.findIndex((s) => s.chunk.id === section);
  const current = list[number];

  useEffect(() => {
    if (!notes || !current) return;
    setProgress(notes.key, section, "started");
    // A lesson is written once, then reused. The student comes back to where they stopped.
    const key = `fm:l4:${notes.key}:${section}`;
    const open = (found: Lesson) => {
      let spot = 0;
      try { spot = Number(localStorage.getItem(`fm:at4:${notes.key}:${section}`)) || 0; } catch {}
      setAt(Math.min(spot, found.passages.length));
      setLesson(found);
    };
    try {
      const saved = localStorage.getItem(key);
      if (saved) return open(JSON.parse(saved));
    } catch {}
    const stop = new AbortController();
    setProblem("");
    fetch("/api/teach", { method: "POST", signal: stop.signal, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chunk: current.chunk }) })
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body.error || "Something went wrong. Try again.");
        try { localStorage.setItem(key, JSON.stringify(body)); } catch {}
        open(body);
      })
      .catch((e) => { if (!stop.signal.aborted) setProblem((e as Error).message); });
    return () => stop.abort();
  }, [notes, section, tries]);

  if (notes === undefined) return <Screen><p role="status">Opening your notes...</p></Screen>;
  if (!current) return <Screen><Missing /></Screen>;

  const total = lesson?.passages.length ?? 0;
  const p = lesson?.passages[at];
  const answered = !p?.question || pick !== null;

  function go(n: number) {
    setAt(n);
    setPick(null);
    try { localStorage.setItem(`fm:at4:${notes!.key}:${section}`, String(n)); } catch {}
    window.scrollTo(0, 0);
  }

  return (
    <Screen>
      <Link href={`/notes/${id}`} className="study-link study-back">All chapters</Link>
      <div>
        <h1 className="title">{current.title}</h1>
        <p className="study-hint">Chunk {number + 1} of {list.length}{p ? `, passage ${at + 1} of ${total}` : ""}</p>
      </div>

      {lesson ? (
        <>
          <progress className="meter" max={total} value={at} aria-label="Passages read" />
          {p ? (
            <div className="split">
              <blockquote className="source" key={at}><span>Your notes, page {p.page}</span>{p.text}</blockquote>
              <div className="teach">
                <section className="study-card">
                  <b className="study-label">In simple words</b>
                  <p className="lesson">{p.plain || "Read this one carefully. It has no explanation yet."}</p>
                  {p.word && <p className="study-hint"><b>{p.word}</b>: {p.meaning}</p>}
                </section>
                {p.question && (
                  <section className="study-card">
                    <h2>{p.question}</h2>
                    <div className="options">
                      {p.options.map((option, i) => (
                        <button key={option} type="button" aria-pressed={pick === i} className={pick === i ? (i === p.answer ? "right" : "wrong") : ""} onClick={() => setPick(i)}>{option}</button>
                      ))}
                    </div>
                    {pick === p.answer && <p role="status" className="yes">Yes, that is it.</p>}
                    {pick !== null && pick !== p.answer && (
                      <div role="status" className="example"><b>Not yet. Another way to see it</b>{p.example} <small>This example is not from your notes.</small></div>
                    )}
                  </section>
                )}
                <div className="study-actions">
                  <button type="button" className="study-link" disabled={at === 0} onClick={() => go(at - 1)}>Back</button>
                  <button type="button" className="study-check" disabled={!answered} onClick={() => go(at + 1)}>{at < total - 1 ? "Next passage" : "Finish the lesson"}</button>
                </div>
              </div>
            </div>
          ) : (
            <section className="study-card">
              <h2>Before you write, remember</h2>
              <ul className="found">{lesson.recap.map((line) => <li key={line}>{line}</li>)}</ul>
              <div className="study-actions">
                <Link href={`/notes/${id}/${section}/practice`} className="btn gold">Now ask me</Link>
                <button type="button" className="study-link" onClick={() => go(0)}>Read it again</button>
              </div>
            </section>
          )}
        </>
      ) : problem ? (
        <>
          <p role="alert" className="study-problem">{problem}</p>
          <button type="button" className="study-link" onClick={() => setTries(tries + 1)}>Try again</button>
          <Link href={`/notes/${id}/${section}/practice`} className="study-link">Skip to the questions</Link>
        </>
      ) : (
        <p role="status">Preparing your lesson...</p>
      )}
    </Screen>
  );
}
