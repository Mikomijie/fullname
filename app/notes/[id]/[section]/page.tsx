"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { sections, useNotes } from "../../../../lib/store";
import type { Idea } from "../../../../lib/types";
import Screen, { Missing } from "../../Screen";

// The teaching screen: one idea at a time, before any question.
export default function Learn() {
  const { id, section } = useParams<{ id: string; section: string }>();
  const notes = useNotes(id);
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [at, setAt] = useState(0);
  const [way, setWay] = useState<"" | "simpler" | "example">("");
  const [problem, setProblem] = useState("");
  const [tries, setTries] = useState(0);

  const list = notes ? sections(notes) : [];
  const number = list.findIndex((s) => s.chunk.id === section);
  const current = list[number];

  useEffect(() => {
    if (!notes || !current) return;
    // A lesson is written once, then reused.
    const key = `fm:l:${notes.key}:${section}`;
    try {
      const saved = localStorage.getItem(key);
      if (saved) return setIdeas(JSON.parse(saved));
    } catch {}
    const stop = new AbortController();
    setProblem("");
    fetch("/api/teach", { method: "POST", signal: stop.signal, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chunk: current.chunk }) })
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body.error || "Something went wrong. Try again.");
        setIdeas(body.ideas);
        try { localStorage.setItem(key, JSON.stringify(body.ideas)); } catch {}
      })
      .catch((e) => { if (!stop.signal.aborted) setProblem((e as Error).message); });
    return () => stop.abort();
  }, [notes, section, tries]);

  if (notes === undefined) return <Screen><p role="status">Opening your notes...</p></Screen>;
  if (!current) return <Screen><Missing /></Screen>;

  const idea = ideas[at];
  const go = (n: number) => { setAt(n); setWay(""); };

  return (
    <Screen>
      <Link href={`/notes/${id}`} className="study-link study-back">All chapters</Link>
      <div>
        <h1 className="title">{current.title}</h1>
        <p className="study-hint">Part {number + 1} of {list.length}{idea ? `, idea ${at + 1} of ${ideas.length}` : ""}</p>
      </div>

      {idea ? (
        <>
          <div className="bars" aria-hidden="true">{ideas.map((_, i) => <span key={i} className={i <= at ? "on" : ""} />)}</div>
          <section className="study-card">
            <h2>{idea.title}</h2>
            <p className="lesson">{way === "simpler" ? idea.simpler : idea.plain}</p>
            <blockquote className="source"><span>From your notes, page {idea.page}</span><mark>{idea.quote}</mark></blockquote>
            {way === "example" && <div className="example"><b>Not from your notes</b>{idea.example}</div>}
            <div className="chips" role="group" aria-label="Explain it another way">
              <button type="button" aria-pressed={way === "simpler"} onClick={() => setWay(way === "simpler" ? "" : "simpler")}>Say it simpler</button>
              <button type="button" aria-pressed={way === "example"} onClick={() => setWay(way === "example" ? "" : "example")}>Give me an example</button>
            </div>
          </section>
          <div className="study-actions">
            <button type="button" className="study-link" disabled={at === 0} onClick={() => go(at - 1)}>Back</button>
            {at < ideas.length - 1 ? (
              <button type="button" className="study-check" onClick={() => go(at + 1)}>I get it, next</button>
            ) : (
              <Link href={`/notes/${id}/${section}/practice`} className="btn gold">Now ask me</Link>
            )}
          </div>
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
