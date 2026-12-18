"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { markOnline } from "../../lib/markClient";
import { closeEnough, readNumber } from "../../lib/numeric";
import type { Part, Question, Result } from "../../lib/types";

type Onward = { href: string; label: string };
type Props = { questions: Question[]; onward: Onward; all: string; onFinished: () => void };
type Outcome = { score: number; missed: string[] };
type Sure = "sure" | "unsure" | "guess" | "skip";

// One question at a time: answer, say how sure you are, see the marks, then write it again.
export default function Practice({ questions, onward, all, onFinished }: Props) {
  const [index, setIndex] = useState(0);
  const [outcomes, setOutcomes] = useState<Outcome[]>([]);
  const [finished, setFinished] = useState(false);
  const total = questions.reduce((n, q) => n + q.marks, 0);

  if (finished) {
    const got = outcomes.reduce((n, o) => n + (o?.score ?? 0), 0);
    const missed = outcomes.flatMap((o) => o?.missed ?? []);
    return (
      <section className="study-card done-card">
        <span className="done-tick" aria-hidden="true">&#10003;</span>
        <h2 role="status">Chunk done</h2>
        <p>You got {got} of {total} marks.</p>
        <ul className="qm-rows">
          {questions.map((q, i) => (
            <li key={i}><span>{q.command}: {q.question}</span><b>{outcomes[i]?.score ?? 0} of {q.marks}</b></li>
          ))}
        </ul>
        {missed.length > 0 && (
          <>
            <b className="study-label">Look at these again</b>
            <ul className="found">{missed.slice(0, 6).map((m, i) => <li key={i}>{m}</li>)}</ul>
          </>
        )}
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
      marked={(o) => setOutcomes((old) => { const list = [...old]; list[index] = o; return list; })}
      next={() => {
        if (index < questions.length - 1) return setIndex(index + 1);
        setFinished(true);
        onFinished();
      }}
    />
  );
}

function Card({ q, number, total, next, marked }: { q: Question; number: number; total: number; next: () => void; marked: (o: Outcome) => void }) {
  const fresh = () => Array.from({ length: Math.max(q.items.length, 2) }, () => "");
  const [texts, setTexts] = useState<string[]>(fresh);
  const [steps, setSteps] = useState(4);
  const [chosen, setChosen] = useState<number[]>(() => (q.type === "each" && q.pick >= q.items.length ? q.items.map((_, i) => i) : []));
  const [number_, setNumber] = useState("");
  const [results, setResults] = useState<Result[] | null>(null);
  const [shown, setShown] = useState<number[]>([]); // which points were marked
  const [numOk, setNumOk] = useState(false);
  const [sure, setSure] = useState<Sure | null>(null);
  const [first, setFirst] = useState<number | null>(null);
  const [again, setAgain] = useState(false);
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const [problem, setProblem] = useState("");

  // The boxes the student writes in, for this kind of question.
  const fields: { label: string; at: number; rows: number }[] =
    q.type === "describe" ? [{ label: "Describe it", at: 0, rows: 3 }, { label: "Your example", at: 1, rows: 3 }]
    : q.type === "steps" ? Array.from({ length: steps }, (_, i) => ({ label: `Step ${i + 1}`, at: i, rows: 2 }))
    : q.type === "compare" ? q.items.map((it, i) => ({ label: `About ${it}`, at: i, rows: 3 }))
    : q.type === "each" ? [...chosen].sort((a, b) => a - b).map((i) => ({ label: q.items[i], at: i, rows: 2 }))
    : q.type === "numeric" ? [{ label: "Your working", at: 0, rows: 3 }]
    : [{ label: "Your answer", at: 0, rows: q.type === "explain" ? 5 : 3 }];

  const parts: Part[] = fields.filter((f) => (texts[f.at] ?? "").trim()).map((f) => ({ label: f.label, text: texts[f.at].trim() }));
  const ready = q.type === "numeric" ? !!number_.trim() : parts.length > 0;
  const relevant = q.type === "each" ? q.points.map((_, i) => i).filter((i) => chosen.includes(q.points[i].item ?? -1)) : q.points.map((_, i) => i);
  const marks = q.marks;
  const score = (results?.filter((r) => r.state === "ok").length ?? 0) + (q.numeric && numOk ? 1 : 0);
  const revealed = !!results && sure !== null;

  useEffect(() => {
    if (!revealed || !results) return;
    const missed = shown.filter((p, k) => results[k]?.state !== "ok").map((p) => q.points[p].point);
    marked({ score, missed });
    setFirst((f) => (f === null ? score : f));
  }, [revealed]);

  function setText(at: number, value: string) {
    setTexts((old) => { const list = [...old]; while (list.length <= at) list.push(""); list[at] = value; return list; });
  }

  function toggle(i: number) {
    setChosen((old) => (old.includes(i) ? old.filter((x) => x !== i) : old.length < q.pick ? [...old, i] : old));
  }

  async function check() {
    setProblem("");
    if (q.numeric) { const n = readNumber(number_); setNumOk(n !== null && closeEnough(n, q.numeric.answer)); }
    setAsking(true);
    setSure(null);
    setShown(relevant);
    if (!parts.length) return setResults(relevant.map(() => ({ state: "missed", said: "" })));
    setBusy(true);
    try {
      setResults(await markOnline({ type: q.type, question: q.question, items: q.items, points: relevant.map((i) => q.points[i]), parts }));
    } catch (e) {
      setProblem((e as Error).message);
      setAsking(false);
    }
    setBusy(false);
  }

  function giveUp() {
    setShown(relevant);
    setNumOk(false);
    setResults(relevant.map(() => ({ state: "missed", said: "" })));
    setSure("skip");
    setAsking(true);
  }

  function writeAgain() {
    setTexts(fresh());
    setSteps(4);
    setNumber("");
    setResults(null);
    setSure(null);
    setAsking(false);
    setAgain(true);
  }

  const full = score === marks;
  const talk = sure === "sure" ? (full ? ["You were sure, and you were right.", "Well done. Try this one again in a few days to keep it."] : ["You were sure, and something slipped.", "This is the best moment to learn it. Read what was missed once, slowly, then write it again."])
    : sure === "unsure" ? (full ? ["You were not sure, but you knew it.", "Trust yourself a little more."] : ["You were not sure, and part of it was missing.", "Good instinct. Read what was missed, then try again."])
    : sure === "guess" ? (full ? ["A guess that scored.", "You may know more than you think. Try it again later to be sure."] : ["A guess.", "Now you know what the answer needs."])
    : null;

  return (
    <>
      <section className="study-card">
        <div className="study-meta"><span className="qm-chip">{again ? "Write it again" : q.command}</span><span>{marks} marks</span></div>
        <p className="study-hint">Question {number} of {total}</p>
        <h2>{q.question}</h2>
        {q.hint && !asking && <p className="study-hint">{q.hint}</p>}

        {q.type === "each" && !asking && (
          <>
            <b className="study-label">Pick {q.pick < q.items.length ? `any ${q.pick}` : "each one"}: {chosen.length} of {q.pick} chosen</b>
            <div className="chips" role="group" aria-label="Pick what to answer">
              {q.items.map((it, i) => <button key={it} type="button" aria-pressed={chosen.includes(i)} onClick={() => toggle(i)}>{it}</button>)}
            </div>
          </>
        )}

        {asking ? (
          parts.length > 0 && <p className="study-said"><b>You wrote:</b> {parts.map((p) => p.text).join(" / ")}{q.numeric ? ` / Answer: ${number_}` : ""}</p>
        ) : (
          <>
            {fields.map((f) => (
              <div className="qm-field" key={f.at + f.label}>
                <label htmlFor={`f${f.at}`} className="study-label">{f.label}</label>
                <textarea id={`f${f.at}`} rows={f.rows} maxLength={2000} value={texts[f.at] ?? ""} placeholder="Write it in your own words" disabled={busy} onChange={(e) => setText(f.at, e.target.value)} />
              </div>
            ))}
            {q.type === "steps" && steps < 12 && <button type="button" className="study-link" onClick={() => setSteps(steps + 1)}>Add a step</button>}
            {q.numeric && (
              <div className="qm-field">
                <label htmlFor="answer" className="study-label">Your answer{q.numeric.unit ? ` (${q.numeric.unit})` : ""}</label>
                <input id="answer" className="qm-number" inputMode="decimal" value={number_} onChange={(e) => setNumber(e.target.value)} />
              </div>
            )}
            <div className="study-actions">
              <button type="button" className="study-check" disabled={busy || !ready || (q.type === "each" && chosen.length === 0)} onClick={check}>Check my answer</button>
              <button type="button" className="study-link" disabled={busy} onClick={giveUp}>I don&apos;t know yet</button>
            </div>
          </>
        )}
        <p role="alert" className="study-problem">{problem}</p>
      </section>

      {asking && !revealed && (
        <section className="study-card">
          <b className="study-label">How sure are you?</b>
          <div className="chips" role="group" aria-label="How sure are you">
            {([["sure", "Sure"], ["unsure", "Not sure"], ["guess", "Guess"]] as const).map(([key, label]) => (
              <button key={key} type="button" aria-pressed={sure === key} onClick={() => setSure(key)}>{label}</button>
            ))}
          </div>
          <p role="status" className="study-hint">{results ? "Tap one to see your marks. It takes a second and it helps you remember." : "Marking your answer..."}</p>
        </section>
      )}

      {revealed && results && (
        <section className="study-card">
          <h2 role="status">{full ? "Full marks." : `${score} of ${marks} marks`}</h2>
          {again && <p className="study-hint">First try: {first} of {marks}</p>}
          <ul className="study-points">
            {q.numeric && (
              <li>
                <i className={numOk ? "got" : ""}>{numOk ? "\u2713" : ""}</i>
                <div>
                  <b>The final answer{numOk ? "" : ` should be ${q.numeric.answer}${q.numeric.unit ? " " + q.numeric.unit : ""}`}</b>
                  <span className="qm-note">{q.numeric.working}. Worked out by the app.</span>
                </div>
              </li>
            )}
            {shown.map((pi, k) => {
              const p = q.points[pi];
              const r = results[k] ?? { state: "missed", said: "" };
              return (
                <li key={pi}>
                  <i className={r.state === "ok" ? "got" : r.state === "order" ? "order" : ""}>{r.state === "ok" ? "\u2713" : r.state === "order" ? "!" : ""}</i>
                  <div>
                    <b>{p.point} <span className={`qm-pill ${r.state}`}>{r.state === "ok" ? "Covered" : r.state === "order" ? "Out of order" : "Missed"}</span></b>
                    {r.state === "ok" && <span className="qm-note">You wrote: &ldquo;{r.said}&rdquo;</span>}
                    {r.state === "order" && <span className="qm-note">You put this in the wrong place. Check the order in your notes.</span>}
                    {r.state !== "ok" && <blockquote><span>From your notes, page {p.page}</span>{p.quote}</blockquote>}
                  </div>
                </li>
              );
            })}
          </ul>
          {talk && <div role="status" className="example"><b>{talk[0]}</b> {talk[1]}</div>}
          <div className="study-actions">
            {!full && <button type="button" className="study-check" onClick={writeAgain}>Write it again</button>}
            <button type="button" className="study-next" onClick={next}>{number < total ? "Next question" : "Finish this chunk"}</button>
          </div>
        </section>
      )}
    </>
  );
}
