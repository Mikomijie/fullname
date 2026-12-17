"use client";
import { useState } from "react";
import type { Passage } from "../../../../lib/types";

// A short theory question: write first, then compare with what the notes say.
export default function Check({ passage, onMissed }: { passage: Passage; onMissed: (missed: string[] | null) => void }) {
  const [answer, setAnswer] = useState("");
  const [shown, setShown] = useState(false);
  const [got, setGot] = useState<number[]>([]);
  const report = (ticked: number[]) => onMissed(passage.points.filter((_, i) => !ticked.includes(i)).map((p) => p.point));

  function show() {
    setShown(true);
    report(got);
  }

  function tick(i: number) {
    const next = got.includes(i) ? got.filter((n) => n !== i) : [...got, i];
    setGot(next);
    report(next);
  }

  return (
    <section className="study-card">
      <h2>{passage.question}</h2>
      <textarea rows={3} aria-label="Your answer" placeholder="Write it in your own words" value={answer} readOnly={shown} onChange={(e) => setAnswer(e.target.value)} />
      {shown ? (
        <>
          <p role="status" className="study-label">Tick what your answer said</p>
          <ul className="study-points">
            {passage.points.map((p, i) => (
              <li key={p.point}>
                <button type="button" className="tick" aria-pressed={got.includes(i)} aria-label={p.point} onClick={() => tick(i)}>{got.includes(i) ? "\u2713" : ""}</button>
                <div>
                  <b>{p.point}</b>
                  <blockquote><span>Your notes, page {p.page}</span>{p.quote}</blockquote>
                </div>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <div className="study-actions">
          <button type="button" className="study-check" disabled={!answer.trim()} onClick={show}>Compare</button>
          <button type="button" className="study-link" onClick={show}>I don't know yet</button>
        </div>
      )}
    </section>
  );
}
