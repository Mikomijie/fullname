"use client";
import { useState } from "react";
import type { Passage } from "../../../../lib/types";

const WAYS = [["simpler", "Simpler"], ["steps", "Step by step"], ["example", "Example"]] as const;

// The explanation, with other ways of putting it for when it does not land.
export default function Explain({ passage }: { passage: Passage }) {
  const [way, setWay] = useState<(typeof WAYS)[number][0] | null>(null);
  return (
    <section className="study-card">
      <b className="study-label">In simple words</b>
      <p className="lesson">{passage.plain || "Read this one carefully. It has no explanation yet."}</p>
      {passage.word && <p className="study-hint"><b>{passage.word}</b>: {passage.meaning}</p>}
      <div className="chips">
        {WAYS.filter(([key]) => passage[key].length).map(([key, label]) => (
          <button key={key} type="button" aria-pressed={way === key} onClick={() => setWay(way === key ? null : key)}>{label}</button>
        ))}
      </div>
      {way === "simpler" && <div role="status" className="example">{passage.simpler}</div>}
      {way === "steps" && <ol role="status" className="example in-steps">{passage.steps.map((s) => <li key={s}>{s}</li>)}</ol>}
      {way === "example" && <div role="status" className="example">{passage.example}<small>This example is not from your notes.</small></div>}
    </section>
  );
}
