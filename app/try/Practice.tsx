"use client";
import Link from "next/link";
import { useState } from "react";
import type { Question } from "../../lib/types";

type Onward = { href: string; label: string };
type Props = { questions: Question[]; onward: Onward; all: string; onFinished: () => void };

// One question at a time: answer, see the marks, then write it again. A summary ends the chunk.
export default function Practice({ questions, onward, all, onFinished }: Props) {
  const [index, setIndex] = useState(0);
  const [scores, setScores] = useState<number[]>([]);
  const [finished, setFinished] = useState(false);
  const total = questions.reduce((n, q) => n + q.points.length, 0);

  if (finished) {
    return (
      <section className="study-card done-card">
        <span className="done-tick" aria-hidden="true">&#10003;</span>
        <h2 role="status">Chunk done</h2>
        <p>You got {scores.reduce((n, s) => n + (s ?? 0), 0)} of {total} marks.</p>
        <Link href={onward.href} className="btn gold">{onward.label}</Link>
        <div className="study-actions">
          <button type="button" className="study-link" onClick={() => { setIndex(0); setFinished(false); }}>Answer them again</button>
          <Link href={all} className="study-link">All chapters</Link>
        </div>
      </section>
    );
  }

  return (
    <Card
      key={index}
      q={questions[index]}
      number={index + 1}
      total={questions.length}
      marked={(score) => setScores((old) => { const list = [...old]; list[index] = score; return list; })}
      next={() => {
        if (index < questions.length - 1) return setIndex(index + 1);
        setFinished(true);
        onFinished();
      }}
    />
  );
}

function Card({ q, number, total, next, marked }: { q: Question; number: number; total: number; next: () => void; marked: (score: number) => void }) {
  const [text, setText] = useState("");
  const [covered, setCovered] = useState<boolean[] | null>(null);
  const [first, setFirst] = useState<number | null>(null);
  const [again, setAgain] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  const marks = q.points.length;
  const score = covered?.filter(Boolean).length ?? 0;

  function show(result: boolean[]) {
    marked(result.filter(Boolean).length);
    setCovered(result);
    if (first === null) setFirst(result.filter(Boolean).length);
  }

  async function check() {
    setBusy(true);
    setProblem("");
    try {
      const res = await fetch("/api/mark", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: q.question, points: q.points, answer: text }) });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "Something went wrong. Try again.");
      show(body.covered);
    } catch (e) {
      setProblem((e as Error).message);
    }
    setBusy(false);
  }

  function writeAgain() {
    setText("");
    setCovered(null);
    setAgain(true);
  }

  return (
    <>
      <section className="study-card">
        <div className="study-meta"><span>{again ? "Write it again" : `Question ${number} of ${total}`}</span><span>{marks} marks</span></div>
        <h2>{q.question}</h2>
        {again && !covered && <p className="study-hint">The notes are hidden now. Write the whole answer.</p>}
        {covered ? (
          text.trim() && <p className="study-said"><b>You wrote:</b> {text}</p>
        ) : (
          <>
            <label htmlFor="answer" className="study-label">Your answer</label>
            <textarea id="answer" rows={3} maxLength={2000} placeholder="Write it in your own words" value={text} disabled={busy} onChange={(e) => setText(e.target.value)} />
          </>
        )}
        {!covered && (
          <div className="study-actions">
            <button type="button" className="study-check" disabled={busy || !text.trim()} onClick={check}>{busy ? "Marking..." : "Check my marks"}</button>
            <button type="button" className="study-link" disabled={busy} onClick={() => show(q.points.map(() => false))}>I don&apos;t know yet</button>
          </div>
        )}
        <p role="alert" className="study-problem">{problem}</p>
      </section>

      {covered && (
        <section className="study-card">
          <h2 role="status">{score === marks ? "Full marks." : `${score} of ${marks} marks`}</h2>
          {again && <p className="study-hint">First try: {first} of {marks}</p>}
          <ul className="study-points">
            {q.points.map((p, i) => (
              <li key={p.point}>
                <i className={covered[i] ? "got" : ""}>{covered[i] ? "\u2713" : ""}</i>
                <div>
                  <b>{p.point}</b>
                  {!covered[i] && <blockquote><span>From your notes, page {p.page}</span>{p.quote}</blockquote>}
                </div>
              </li>
            ))}
          </ul>
          <div className="study-actions">
            {score < marks && <button type="button" className="study-check" onClick={writeAgain}>Write it again</button>}
            <button type="button" className="study-next" onClick={next}>{number < total ? "Next question" : "Finish this chunk"}</button>
          </div>
        </section>
      )}
    </>
  );
}
