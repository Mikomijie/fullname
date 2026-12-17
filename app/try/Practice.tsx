"use client";
import { useState } from "react";
import type { Question } from "../../lib/types";

// One question at a time: answer, see the marks, then write it again.
export default function Practice({ questions }: { questions: Question[] }) {
  const [index, setIndex] = useState(0);
  return <Card key={index} q={questions[index]} number={index + 1} total={questions.length} next={() => setIndex((index + 1) % questions.length)} />;
}

function Card({ q, number, total, next }: { q: Question; number: number; total: number; next: () => void }) {
  const [text, setText] = useState("");
  const [covered, setCovered] = useState<boolean[] | null>(null);
  const [first, setFirst] = useState<number | null>(null);
  const [again, setAgain] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  const marks = q.points.length;
  const score = covered?.filter(Boolean).length ?? 0;

  function show(result: boolean[]) {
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
        <label htmlFor="answer" className="study-label">Your answer</label>
        <textarea id="answer" rows={4} maxLength={2000} placeholder="Write it in your own words" value={text} disabled={busy || covered !== null} onChange={(e) => setText(e.target.value)} />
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
            <button type="button" className="study-next" onClick={next}>Next question</button>
          </div>
        </section>
      )}
    </>
  );
}
