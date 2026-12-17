"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { holdFile } from "../../lib/handoff";
import { createClient } from "../../lib/supabase/client";
import { QUESTIONS } from "./questions";
import Picture from "./Picture";
import "./welcome.css";

const STEPS = ["Try one question", "How you learn", "Your notes"];
const HEADS = [
  ["Try one question first.", "Pick any topic. This is only to show how it works, and nothing is saved."],
  ["What helps when you get stuck?", "Pick one. Your lessons will start that way."],
  ["Now bring your own notes.", "We ask questions from what is in them, and show you the page."],
];
const HELP = [
  ["hint", "Give me a hint first", "A nudge, then I try again."],
  ["example", "Show me an example", "Something from everyday life."],
  ["steps", "Break it into small steps", "One small question at a time."],
];

export default function Welcome() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [help, setHelp] = useState(HELP[0][0]);
  const [problem, setProblem] = useState("");
  const [name, setName] = useState("");
  const [topic, setTopic] = useState(0);
  const [text, setText] = useState("");
  const [mode, setMode] = useState<"" | "check" | "unsure">("");

  useEffect(() => {
    createClient()?.auth.getUser().then(({ data }) => setName(data.user?.user_metadata?.name ?? ""));
  }, []);

  // Remembered on the account, so this is only shown once.
  async function finish(pdf?: File) {
    if (pdf) holdFile(pdf);
    await createClient()?.auth.updateUser({ data: { onboarded: true, help } });
    router.push("/try");
  }

  async function useSample() {
    const res = await fetch("/biology-notes.pdf");
    if (!res.ok) return setProblem("The sample notes didn't load. Try your own PDF.");
    finish(new File([await res.blob()], "biology-notes.pdf", { type: "application/pdf" }));
  }

  const q = QUESTIONS[topic];
  const got = q.points.map(([, match]) => mode === "check" && match.test(text.toLowerCase()));
  const score = got.filter(Boolean).length;

  return (
    <div className="w">
      <aside className="w-side">
        <div className="w-top">
          <Link href="/" className="brand">
            <svg aria-hidden="true" width="34" height="34" viewBox="0 0 48 48">
              <path fill="#f2c14e" d="M24 2C36.15 2 46 11.4 46 23S36.15 44 24 44c-3.1 0-6-.6-8.7-1.7L4 46l3.2-10.2C4 32.2 2 27.8 2 23 2 11.4 11.85 2 24 2Z" />
              <path fill="none" stroke="#0a3538" strokeWidth="5.5" strokeLinecap="round" d="M17.53 14.10A11 11 0 0 1 30.47 14.10M34.94 21.85A11 11 0 0 1 28.47 33.05M19.53 33.05A11 11 0 0 1 13.06 21.85" />
            </svg>
            full marks
          </Link>
          <button type="button" className="w-skip" onClick={() => finish()}>Skip for now</button>
        </div>
        <div className="w-head">
          <h1>{step === 0 && name ? `Hi ${name}. ` : ""}{HEADS[step][0]}</h1>
          <p>{HEADS[step][1]}</p>
        </div>
        <ol className="w-steps">
          {STEPS.map((s, i) => (
            <li key={s} className={i < step ? "done" : ""} aria-current={i === step ? "step" : undefined}><span>{i < step ? "\u2713" : i + 1}</span><b>{s}</b></li>
          ))}
        </ol>
      </aside>

      <main className="w-main">
        <div className="w-col">
          {step === 0 && (<>
          <div className="w-topics" role="group" aria-label="Pick a topic">
            {QUESTIONS.map((item, i) => (
              <button key={item.topic} type="button" aria-pressed={i === topic} onClick={() => { setTopic(i); setText(""); setMode(""); }}>{item.topic}</button>
            ))}
          </div>

          <section className="w-card">
            <div className="w-meta"><span>A practice question</span><span>3 marks</span></div>
            <h2>{q.ask}</h2>
            <Picture topic={topic} got={got} answered={mode !== ""} alt={q.alt} />
            <label htmlFor="answer">Your answer. A guess is fine. The picture fills in with your marks.</label>
            <textarea id="answer" rows={3} placeholder="Write what you think" value={text} onChange={(e) => { setText(e.target.value); setMode(""); }} />
            {mode && (
              <div className="w-result">
                <b role="status">{mode === "unsure" ? "That is fine. These would earn the marks." : `${score} of 3 marks. ${score < 3 ? "Missing some is normal before a lesson." : "You knew this one."}`}</b>
                <ul>
                  {q.points.map(([point], i) => (
                    <li key={point}><i className={got[i] ? "got" : ""}>{got[i] ? "\u2713" : ""}</i>{point}</li>
                  ))}
                </ul>
              </div>
            )}
            <div className="w-actions">
              <button type="button" className="w-check" disabled={!text.trim()} onClick={() => setMode("check")}>Check my marks</button>
              <button type="button" className="w-unsure" onClick={() => setMode("unsure")}>I don&apos;t know yet</button>
            </div>
          </section>

          <button type="button" className="btn dark w-next" onClick={() => setStep(1)}>Continue</button>
          </>)}

          {step === 1 && (<>
            {HELP.map(([id, title, sub]) => (
              <button key={id} type="button" className="w-choice" aria-pressed={help === id} onClick={() => setHelp(id)}>
                <b>{title}</b>
                <span>{sub}</span>
              </button>
            ))}
            <p className="w-small">You can change this later.</p>
            <button type="button" className="btn dark w-next" onClick={() => setStep(2)}>Continue</button>
          </>)}

          {step === 2 && (<>
            <section className="w-drop">
              <h2>Add your first PDF</h2>
              <p>Typed notes, up to 30 MB.</p>
              <label className="btn dark">
                Choose a PDF
                <input type="file" accept="application/pdf" onChange={(e) => e.target.files?.[0] && finish(e.target.files[0])} />
              </label>
            </section>
            <button type="button" className="w-choice" onClick={useSample}>
              <b>No notes with you?</b>
              <span>Use our 3-page biology notes.</span>
            </button>
            <p role="alert" className="w-small">{problem}</p>
          </>)}
        </div>
      </main>
    </div>
  );
}

