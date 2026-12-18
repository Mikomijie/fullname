"use client";
import { useState } from "react";
import { markOnline } from "../../../../lib/markClient";
import type { Passage, Result } from "../../../../lib/types";

// A short question after each passage. The AI marks it, point by point, from the notes only.
export default function Check({ passage, onMissed }: { passage: Passage; onMissed: (missed: string[] | null) => void }) {
  const [answer, setAnswer] = useState("");
  const [results, setResults] = useState<Result[] | null>(null);
  const [rung, setRung] = useState<Record<number, number>>({}); // 1: the notes, 2: the answer
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [skipped, setSkipped] = useState(false);

  const score = results?.filter((r) => r.state === "ok").length ?? 0;
  const total = passage.points.length;

  function done(list: Result[]) {
    setResults(list);
    onMissed(passage.points.filter((_, i) => list[i].state !== "ok").map((p) => p.point));
  }

  async function check() {
    setBusy(true);
    setProblem("");
    try {
      done(await markOnline({ type: "define", question: passage.question, items: [], points: passage.points, parts: [{ label: "Your answer", text: answer.trim() }] }));
    } catch (e) {
      setProblem((e as Error).message);
    }
    setBusy(false);
  }

  return (
    <section className="study-card">
      <div className="study-meta"><span>Quick check</span><span>{total} marks</span></div>
      <h2>{passage.question}</h2>
      <textarea rows={3} aria-label="Your answer" placeholder="Write it in your own words" value={answer} readOnly={!!results || busy} maxLength={2000} onChange={(e) => setAnswer(e.target.value)} />
      {!results ? (
        <div className="study-actions">
          <button type="button" className="study-check" disabled={busy || !answer.trim()} onClick={check}>{busy ? "Marking..." : "Check my answer"}</button>
          <button type="button" className="study-link" disabled={busy} onClick={() => { setSkipped(true); done(passage.points.map(() => ({ state: "missed", said: "" }))); }}>I don&apos;t know yet</button>
        </div>
      ) : (
        <>
          <p role="status" className="study-label">{skipped ? `No problem. There ${total === 1 ? "is 1 point" : `are ${total} points`} to find. Open a hint when you want one.` : score === total ? "Full marks." : `${score} of ${total} marks`}</p>
          <ul className="study-points">
            {passage.points.map((p, i) => {
              const ok = results[i].state === "ok";
              const step = rung[i] ?? 0;
              return (
                <li key={p.point}>
                  <i className={ok ? "got" : ""}>{ok ? "\u2713" : ""}</i>
                  <div>
                    {ok ? (
                      <>
                        <b>{p.point}</b>
                        <span className="qm-note">You wrote: &ldquo;{results[i].said}&rdquo;</span>
                      </>
                    ) : (
                      <div className="qm-ladder">
                        <b>{step >= 2 ? p.point : skipped ? `Point ${i + 1}` : "A point you missed"}</b>
                        {step === 0 && <button type="button" className="study-link" onClick={() => setRung({ ...rung, [i]: 1 })}>Show it in my notes</button>}
                        {step >= 1 && <blockquote><span>Your notes, page {p.page}</span>{p.quote}</blockquote>}
                        {step === 1 && <button type="button" className="study-link" onClick={() => setRung({ ...rung, [i]: 2 })}>Show me the answer</button>}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
      <p role="alert" className="study-problem">{problem}</p>
    </section>
  );
}

