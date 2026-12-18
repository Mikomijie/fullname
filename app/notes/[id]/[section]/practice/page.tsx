"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { sections, setProgress, useNotes } from "../../../../../lib/store";
import type { Question } from "../../../../../lib/types";
import Practice from "../../../../try/Practice";
import { readySample } from "../../../../../lib/sample";
import Screen, { Missing } from "../../../Screen";

// Past questions the student pasted in, so the new ones sound like their lecturer's.
function pastQuestions(key: string): string {
  try { return localStorage.getItem(`fm:past:${key}`) ?? ""; } catch { return ""; }
}

// Questions on one chunk, asked after it has been taught.
export default function Ask() {
  const { id, section } = useParams<{ id: string; section: string }>();
  const notes = useNotes(id);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [problem, setProblem] = useState("");
  const [tries, setTries] = useState(0);

  const list = notes ? sections(notes) : [];
  const at = list.findIndex((s) => s.chunk.id === section);
  const current = list[at];
  const following = list[at + 1];

  useEffect(() => {
    if (!notes || !current) return;
    // Saved questions are reused, so the daily AI limit lasts longer.
    const key = `fm:q5:${notes.key}:${section}:${pastQuestions(notes.key).length}`;
    try {
      const saved = localStorage.getItem(key);
      if (saved) return setQuestions(JSON.parse(saved));
    } catch {}
    const stop = new AbortController();
    setProblem("");
    // Ready-made sample notes come with saved questions, unless the student added past papers of their own.
    readySample(notes.key).then((ready) => {
      const made = ready?.questions[section];
      if (made?.length && !pastQuestions(notes.key)) return setQuestions(made);
      if (stop.signal.aborted) return;
    fetch("/api/questions", { method: "POST", signal: stop.signal, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chunk: current.chunk, past: pastQuestions(notes.key) }) })
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body.error || "Something went wrong. Try again.");
        setQuestions(body.questions);
        try { localStorage.setItem(key, JSON.stringify(body.questions)); } catch {}
      })
      .catch((e) => { if (!stop.signal.aborted) setProblem((e as Error).message); });
    });
    return () => stop.abort();
  }, [notes, section, tries]);

  if (notes === undefined) return <Screen><p role="status">Opening your notes...</p></Screen>;
  if (!current) return <Screen><Missing /></Screen>;

  return (
    <Screen>
      <Link href={`/notes/${id}/${section}`} className="study-link study-back">Back to the lesson</Link>
      {questions.length > 0 ? (
        <Practice
          key={section}
          questions={questions}
          all={`/notes/${id}`}
          onward={following ? { href: `/notes/${id}/${following.chunk.id}`, label: `Next chunk: ${following.title}` } : { href: `/notes/${id}`, label: "See your chapters" }}
          onFinished={() => setProgress(notes.key, section, "done")}
        />
      ) : problem ? (
        <>
          <p role="alert" className="study-problem">{problem}</p>
          <button type="button" className="study-link" onClick={() => setTries(tries + 1)}>Try again</button>
        </>
      ) : (
        <p role="status">Writing questions from your notes...</p>
      )}
    </Screen>
  );
}
