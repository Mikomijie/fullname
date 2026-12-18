"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { readySample } from "../../../../lib/sample";
import { sections, setProgress, useNotes } from "../../../../lib/store";
import { tidy } from "../../../../lib/titles";
import type { Lesson } from "../../../../lib/types";
import Screen, { Missing } from "../../Screen";
import Check from "./Check";
import Explain from "./Explain";
import NoteText from "./NoteText";

// The lesson: every passage of the chunk in order, each with a short theory question.
export default function Learn() {
  const { id, section } = useParams<{ id: string; section: string }>();
  const notes = useNotes(id);
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [at, setAt] = useState(0);
  const [missed, setMissed] = useState<string[] | null>(null);
  const [again, setAgain] = useState<Record<number, string[]>>({});
  const [problem, setProblem] = useState("");
  const [tries, setTries] = useState(0);
  // Small screens show one side at a time.
  const [side, setSide] = useState<"explain" | "notes">("explain");
  const [touch, setTouch] = useState<{ x: number; y: number } | null>(null);

  const list = notes ? sections(notes) : [];
  const number = list.findIndex((s) => s.chunk.id === section);
  const current = list[number];

  useEffect(() => {
    if (!notes || !current) return;
    setProgress(notes.key, section, "started");
    // A lesson is written once, then reused. The student comes back to where they stopped.
    const key = `fm:l5:${notes.key}:${section}`;
    const open = (found: Lesson) => {
      let spot = 0;
      try { spot = Number(localStorage.getItem(`fm:at5:${notes.key}:${section}`)) || 0; } catch {}
      setAt(Math.min(spot, found.passages.length));
      try { setAgain(JSON.parse(localStorage.getItem(`fm:miss5:${notes.key}:${section}`) ?? "{}")); } catch {}
      setLesson(found);
    };
    try {
      const saved = localStorage.getItem(key);
      if (saved) return open(JSON.parse(saved));
    } catch {}
    const stop = new AbortController();
    setProblem("");
    // Ready-made sample notes open from a saved lesson, with no AI wait.
    readySample(notes.key).then((ready) => {
      const made = ready?.lessons[section];
      if (made) return open(made);
      if (stop.signal.aborted) return;
    fetch("/api/teach", { method: "POST", signal: stop.signal, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chunk: current.chunk }) })
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body.error || "Something went wrong. Try again.");
        try { localStorage.setItem(key, JSON.stringify(body)); } catch {}
        open(body);
      })
      .catch((e) => { if (!stop.signal.aborted) setProblem((e as Error).message); });
    });
    return () => stop.abort();
  }, [notes, section, tries]);

  if (notes === undefined) return <Screen><p role="status">Opening your notes...</p></Screen>;
  if (!current) return <Screen><Missing /></Screen>;

  const total = lesson?.passages.length ?? 0;
  const p = lesson?.passages[at];
  const answered = !p?.question || missed !== null;
  const review = Object.values(again).flat();

  function go(n: number) {
    // What was not ticked comes back at the end of the lesson.
    if (missed) {
      const kept = { ...again, [at]: missed };
      setAgain(kept);
      try { localStorage.setItem(`fm:miss5:${notes!.key}:${section}`, JSON.stringify(kept)); } catch {}
    }
    setAt(n);
    setMissed(null);
    setSide("explain");
    try { localStorage.setItem(`fm:at5:${notes!.key}:${section}`, String(n)); } catch {}
    window.scrollTo(0, 0);
  }

  return (
    <Screen>
      <Link href={`/notes/${id}`} className="study-link study-back">All chapters</Link>
      <div>
        <h1 className="title">{tidy(current.title).name}</h1>
        <p className="study-hint">Chunk {number + 1} of {list.length}{p ? `, passage ${at + 1} of ${total}` : ""}</p>
      </div>

      {lesson ? (
        <>
          <progress className="meter" max={total} value={at} aria-label="Passages read" />
          {p ? (
            <>
              <div className="switch" role="group" aria-label="What to show">
                <button type="button" aria-pressed={side === "explain"} onClick={() => setSide("explain")}>Explanation</button>
                <button type="button" aria-pressed={side === "notes"} onClick={() => setSide("notes")}>Your notes</button>
              </div>
              <div
                className={`split show-${side}`}
                onTouchStart={(e) => setTouch({ x: e.touches[0].clientX, y: e.touches[0].clientY })}
                onTouchEnd={(e) => {
                  if (!touch) return;
                  const x = e.changedTouches[0].clientX - touch.x;
                  const y = e.changedTouches[0].clientY - touch.y;
                  if (Math.abs(x) > 70 && Math.abs(x) > Math.abs(y) * 2) setSide(x < 0 ? "notes" : "explain");
                }}
              >
                <blockquote className="source" key={at}><span>Your notes, page {p.page}</span><NoteText text={p.text} /></blockquote>
                <div className="teach">
                  <Explain key={`e${at}`} passage={p} />
                  {p.question && <Check key={`c${at}`} passage={p} onMissed={setMissed} />}
                  <div className="study-actions">
                    <button type="button" className="study-link" disabled={at === 0} onClick={() => go(at - 1)}>Back</button>
                    <button type="button" className="study-check" disabled={!answered} onClick={() => go(at + 1)}>{at < total - 1 ? "Next passage" : "Finish the lesson"}</button>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <section className="study-card">
              <h2>Before you write, remember</h2>
              <ul className="found">{lesson.recap.map((line) => <li key={line}>{line}</li>)}</ul>
              {review.length > 0 && (
                <>
                  <b className="study-label">Look at these again</b>
                  <ul className="found">{review.map((line, i) => <li key={i}>{line}</li>)}</ul>
                </>
              )}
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
        <section className="study-card" role="status">
          <h2>Getting your lesson ready</h2>
          <ol className="rd-steps">
            <li data-s="done"><i /><span><b>Read your pages</b><small>Only your notes are used.</small></span></li>
            <li data-s="doing"><i /><span><b>Finding the main ideas</b><small>This is the slow part.</small></span></li>
            <li data-s="wait"><i /><span><b>Writing them in plain words</b><small>Each one points back to its page.</small></span></li>
          </ol>
          <div className="rd-skel" aria-hidden="true"><i style={{ width: "40%" }} /><i /><i style={{ width: "92%" }} /><i style={{ width: "70%" }} /></div>
          <p className="study-hint">About 10 seconds the first time. Next time this lesson opens straight away.</p>
        </section>
      )}
    </Screen>
  );
}
