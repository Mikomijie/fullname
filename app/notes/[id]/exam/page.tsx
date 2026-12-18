"use client";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { draw, questionPool, type ExamQuestion } from "../../../../lib/exam";
import { useNotes } from "../../../../lib/store";
import { tidy } from "../../../../lib/titles";
import Practice from "../../../try/Practice";
import Screen, { Missing } from "../../Screen";

const TIMES = [0, 15, 30, 45];

function Clock({ minutes }: { minutes: number }) {
  const [left, setLeft] = useState(minutes * 60);
  useEffect(() => {
    const t = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, []);
  const m = Math.floor(left / 60);
  const s = String(left % 60).padStart(2, "0");
  return <div className={`ex-clock${left === 0 ? " out" : ""}`} role="timer">{left === 0 ? "Time is up. Finish the one you are on." : `${m}:${s} left`}</div>;
}

// An exam in the style of a real paper: a set of questions, answer any few, optionally against the clock.
function Exam() {
  const { id } = useParams<{ id: string }>();
  const chapter = useSearchParams().get("chapter") ?? undefined;
  const notes = useNotes(id);
  const [pool, setPool] = useState<ExamQuestion[] | null>(null);
  const [offered, setOffered] = useState<ExamQuestion[]>([]);
  const [picked, setPicked] = useState<number[]>([]);
  const [minutes, setMinutes] = useState(0);
  const [round, setRound] = useState(0);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (!notes) return;
    questionPool(notes, chapter).then(setPool);
  }, [notes, chapter]);

  useEffect(() => {
    if (!pool) return;
    setOffered(draw(pool, 5));
    setPicked([]);
    setStarted(false);
  }, [pool, round]);

  if (notes === undefined) return <Screen><p role="status">Opening your notes...</p></Screen>;
  if (notes === null) return <Screen><Missing /></Screen>;

  const title = chapter ? tidy(notes.chapters.find((c) => c.id === chapter)?.title ?? "").name : notes.name;
  const need = Math.min(3, offered.length);
  const chosen = picked.map((i) => offered[i]);

  if (pool && !pool.length) {
    return (
      <Screen>
        <Link href={`/notes/${id}`} className="study-link study-back">All chapters</Link>
        <section className="study-card">
          <h1>No questions to practise yet</h1>
          <p>A practice exam is made from questions you have already opened. Finish a lesson, open its questions, then come back here.</p>
          <Link href={`/notes/${id}`} className="btn dark">Back to your chapters</Link>
        </section>
      </Screen>
    );
  }

  if (started) {
    return (
      <Screen>
        {minutes > 0 && <Clock minutes={minutes} />}
        <Practice
          key={`${round}-${picked.join(",")}`}
          questions={chosen}
          all={`/notes/${id}`}
          onward={{ href: `/notes/${id}`, label: "Back to your chapters" }}
          onFinished={() => {}}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <Link href={`/notes/${id}`} className="study-link study-back">All chapters</Link>
      <div>
        <h1 className="title">Practice exam</h1>
        <p className="study-hint">{title}. Answer any {need} of these {offered.length}, like a real paper.</p>
      </div>
      <section className="study-card">
        {!pool ? <p role="status">Getting your questions...</p> : (
          <>
            <ul className="ex-pick">
              {offered.map((q, i) => (
                <li key={`${round}-${i}`}>
                  <label>
                    <input
                      type="checkbox"
                      checked={picked.includes(i)}
                      disabled={!picked.includes(i) && picked.length >= need}
                      onChange={() => setPicked(picked.includes(i) ? picked.filter((x) => x !== i) : [...picked, i])}
                    />
                    <span>{q.command}: {q.question}<small>{q.marks} {q.marks === 1 ? "mark" : "marks"}</small></span>
                  </label>
                </li>
              ))}
            </ul>
            <b className="study-label">Time</b>
            <div className="ex-time" role="group" aria-label="Time allowed">
              {TIMES.map((t) => (
                <button key={t} type="button" aria-pressed={minutes === t} onClick={() => setMinutes(t)}>{t ? `${t} minutes` : "No timer"}</button>
              ))}
            </div>
            <button type="button" className="btn gold" disabled={picked.length !== need} onClick={() => setStarted(true)}>
              {picked.length === need ? "Start the exam" : `Pick ${need - picked.length} more`}
            </button>
            <button type="button" className="study-link" onClick={() => setRound(round + 1)}>Give me different questions</button>
          </>
        )}
      </section>
    </Screen>
  );
}

export default function ExamPage() {
  return <Suspense fallback={null}><Exam /></Suspense>;
}
