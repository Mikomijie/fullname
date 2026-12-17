"use client";
import { useState } from "react";
import Link from "next/link";

const HEADLINES = [
  ["Say it", "in your", "own words."],
  ["Write it", "with the", "book shut."],
  ["Find the", "marks you", "missed."],
];

const DEMOS = [
  {
    subject: "Biology", topic: "Osmosis", question: "Explain osmosis.", hint: "which side has more water?",
    first: "Water moves through a selectively permeable membrane.",
    second: "From where there is more water to where there is less.",
    points: ["Water molecules move", "Through a selectively permeable membrane", "From more water to less"],
  },
  {
    subject: "Physics", topic: "Motion", question: "State Newton's first law.", hint: "what about a moving body?",
    first: "A body at rest stays at rest unless a force acts on it.",
    second: "A moving body keeps a steady speed in a straight line.",
    points: ["A body at rest stays at rest", "Unless a force acts on it", "A moving body keeps a steady speed"],
  },
  {
    subject: "English", topic: "Figures of speech", question: "What is a metaphor?", hint: "can you show one?",
    first: "It compares two things without using like or as.",
    second: "For example: the classroom was an oven.",
    points: ["Compares two different things", "Does not use like or as", "Gives an example that fits"],
  },
];

// The three cards take turns. A negative delay sets the order.
const TURN = ["0s", "-24s", "-12s"];

const STEPS = [
  ["Upload your notes", "A long PDF becomes small chapters."],
  ["Answer before we teach", "Write what you already know."],
  ["See every mark", "Each point ticks, with its page."],
  ["Write it on your own", "Hints go away. You write it again."],
];

const HELP = [
  ["Something you have seen", "Start from the kitchen."],
  ["Smaller steps", "One question at a time."],
  ["Your own page", "Back to the line in your notes."],
];

const line = { fill: "none", strokeWidth: 4, strokeLinecap: "round" } as const;
const pen = { fill: "none", stroke: "#211e17", strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const sheet = { stroke: "#211e17", strokeWidth: 3, rx: 8 } as const;

function Logo({ arc }: { arc: string }) {
  return (
    <svg aria-hidden="true" width="40" height="40" viewBox="0 0 48 48">
      <path fill="#f2c14e" d="M24 2C36.15 2 46 11.4 46 23S36.15 44 24 44c-3.1 0-6-.6-8.7-1.7L4 46l3.2-10.2C4 32.2 2 27.8 2 23 2 11.4 11.85 2 24 2Z" />
      <path fill="none" stroke={arc} strokeWidth="5.5" strokeLinecap="round" d="M17.53 14.10A11 11 0 0 1 30.47 14.10M34.94 21.85A11 11 0 0 1 28.47 33.05M19.53 33.05A11 11 0 0 1 13.06 21.85" />
    </svg>
  );
}

// One small drawing for each step.
function Drawing({ step }: { step: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 240 150">
      {step === 0 && (
        <>
          <rect {...sheet} x="28" y="24" width="74" height="100" fill="#fffcf5" transform="rotate(-8 65 74)" />
          <path {...line} stroke="#b9ae8e" d="M44 48h40M44 64h44M44 80h32" />
          <rect x="36" y="94" width="40" height="20" rx="5" fill="#0f4a4e" />
          <text x="56" y="108" fontSize="11" fontWeight="800" textAnchor="middle" fill="#fff">PDF</text>
          <path {...pen} d="M110 74h24m-9-10l10 10-10 10" />
          {["#fffcf5", "#cfe3e1", "#f2c14e"].map((fill, i) => <rect key={fill} {...sheet} x="146" y={20 + i * 40} width="66" height="32" fill={fill} />)}
          <path {...line} stroke="#211e17" d="M158 36h42M158 76h42M158 116h42" />
        </>
      )}
      {step === 1 && (
        <>
          <rect {...sheet} x="44" y="18" width="132" height="118" fill="#fffcf5" />
          <path {...line} stroke="#d5cfbf" d="M60 104h100M60 124h100" />
          <path {...line} stroke="#0f4a4e" d="M60 44h84M60 64h96M60 84h52" />
          <g transform="rotate(38 150 84)" stroke="#211e17" strokeWidth="3" strokeLinejoin="round">
            <rect x="142" y="30" width="17" height="66" rx="4" fill="#f2c14e" />
            <path d="M142 96l8.5 18 8.5-18z" fill="#fffcf5" />
          </g>
        </>
      )}
      {step === 2 && (
        <>
          <rect {...sheet} x="30" y="18" width="180" height="118" fill="#fffcf5" />
          <rect x="46" y="34" width="24" height="24" rx="7" fill="#f2c14e" stroke="#211e17" strokeWidth="3" />
          <rect x="46" y="68" width="24" height="24" rx="7" fill="#f2c14e" stroke="#211e17" strokeWidth="3" />
          <path {...pen} d="M52 46l5 5 8-10M52 80l5 5 8-10" />
          <path {...line} stroke="#211e17" d="M84 46h92M84 80h108" />
          <rect x="46" y="102" width="24" height="24" rx="7" fill="none" stroke="#8c8675" strokeWidth="3" strokeDasharray="6 5" />
          <path {...line} stroke="#b9ae8e" d="M84 114h64" />
          <circle cx="200" cy="30" r="24" fill="#0f4a4e" />
          <text x="200" y="35" fontSize="13" fontWeight="800" textAnchor="middle" fill="#fff">p. 3</text>
        </>
      )}
      {step === 3 && (
        <>
          <g transform="rotate(-6 66 88)">
            <rect {...sheet} x="26" y="40" width="74" height="96" fill="#0f4a4e" />
            <path d="M40 40v96" stroke="#211e17" strokeWidth="3" />
          </g>
          <rect {...sheet} x="112" y="20" width="100" height="116" fill="#fffcf5" transform="rotate(4 162 78)" />
          <path {...line} stroke="#0f4a4e" d="M126 44h72M126 62h72M126 80h72M126 98h72M126 116h42" />
          <circle cx="208" cy="124" r="22" fill="#f2c14e" stroke="#211e17" strokeWidth="3" />
          <path {...pen} d="M198 124l7 7 13-15" />
        </>
      )}
    </svg>
  );
}

function Yam() {
  const edge = { stroke: "#211e17", strokeWidth: 3.5 };
  return (
    <svg role="img" aria-label="A slice of yam in salty water, with water moving out of it" viewBox="0 0 320 210">
      <path {...edge} fill="#cfe3e1" d="M40 92h240c-6 62-52 96-120 96S46 154 40 92z" />
      <ellipse {...edge} cx="160" cy="92" rx="120" ry="20" fill="#e2efed" />
      <rect {...edge} x="112" y="80" width="96" height="62" rx="20" fill="#f7e3b0" />
      <path {...pen} d="M106 112H74m12-10l-13 10 13 10M214 112h32m-12-10l13 10-13 10M160 50v16m-7-7l7 8 7-8" />
      {[[80, 140], [104, 162], [150, 170], [196, 160], [238, 136], [132, 156], [218, 154]].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="4" fill="#fffcf5" stroke="#211e17" strokeWidth="2" />
      ))}
      <text x="160" y="40" fontSize="17" fontWeight="800" textAnchor="middle" fill="#211e17">salty water</text>
    </svg>
  );
}

function Try({ name, marks, className }: { name: string; marks: number; className: string }) {
  return (
    <div className={className} aria-hidden="true">
      <b>{name}</b>
      {["Water moves", "Through a membrane", "More to less"].map((text, i) => (
        <div key={text} className="point">
          {i < marks ? <i className="tick">&#10003;</i> : <i className="empty" />}{text}
        </div>
      ))}
      <strong>{marks} of 3 marks</strong>
    </div>
  );
}

export default function Landing() {
  const [help, setHelp] = useState(0);

  return (
    <>
      <div className="hero">
        <div className="wrap">
          <header className="bar">
            <span className="brand"><Logo arc="#0a3538" />full marks</span>
            <nav className="links">
              <Link href="/login">Log in</Link>
              <Link href="/signup" className="btn small gold">Get started</Link>
            </nav>
          </header>

          <main className="intro">
            <div className="copy">
              <h1 className="words" aria-label="Say it in your own words.">
                {HEADLINES.map(([a, b, c], i) => (
                  <span key={c} aria-hidden="true" style={{ animationDelay: `${i * 4}s` }}>
                    {a}<br />{b}<br /><em className="serif">{c}</em>
                  </span>
                ))}
              </h1>
              <p>Turn your class notes into theory practice. Write an answer, see the marks you earned, and try again until it is yours.</p>
              <div><Link href="/signup" className="btn light">Get started</Link></div>
            </div>

            <div className="demo">
              <div className="pills">
                {DEMOS.map((d, i) => <span key={d.subject} className="pill" style={{ animationDelay: TURN[i] }}>{d.subject}</span>)}
              </div>
              <div className="stack">
                <i className="back1" /><i className="back2" />
                <div className="cards">
                  {DEMOS.map((d, i) => (
                    <article key={d.subject} className="card" style={{ animationDelay: TURN[i] }}>
                      <header><span>{d.subject}, {d.topic}</span><span>3 marks</span></header>
                      <div className="inside">
                        <h3 className="ask">{d.question}</h3>
                        <div className="answer">
                          <div className="t1">{d.first}</div>
                          <div className="t2">{d.second}</div>
                        </div>
                        <div className="hint"><strong>Hint:</strong> {d.hint}</div>
                        <div>
                          {d.points.map((point) => <div key={point} className="point"><i className="tick">&#10003;</i>{point}</div>)}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </div>
          </main>
        </div>
      </div>

      <section className="band marigold">
        <div className="wrap">
          <h2>Theory needs more than reading.</h2>
          <p className="lead">A chatbot hands you the answer. We ask for yours first, then help you with only the part you missed.</p>
          <ol className="steps">
            {STEPS.map(([title, text], i) => (
              <li key={title}>
                <figure><Drawing step={i} /></figure>
                <div><h3><span className="num">{i + 1}</span>{title}</h3><p>{text}</p></div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="band light">
        <div className="wrap pen">
          <div>
            <h2>Pen down first.</h2>
            <p>Before any lesson, write what you remember. It can be one line, and it can be wrong. That shows us where to start.</p>
          </div>
          <div className="photo">
            <img src="/students.webp" alt="Two students working through an exercise book together" />
          </div>
        </div>
      </section>

      <section className="band stuck">
        <div className="wrap">
          <h2>Still stuck? We try another way.</h2>
          <div className="help">
            <div className="tabs">
              {HELP.map(([title, text], i) => (
                <button key={title} type="button" aria-pressed={help === i} onClick={() => setHelp(i)}>
                  <b>{title}</b>{text}
                </button>
              ))}
            </div>
            <div className="pane">
              {help === 0 && <><Yam /><p>A slice of yam left in salty water turns soft. Where did its water go?</p></>}
              {help === 1 && (
                <div>
                  {["What moves?", "What does it pass through?", "Which way does it go?"].map((q, i) => (
                    <div key={q} className="small-step"><span className="num">{i + 1}</span>{q}</div>
                  ))}
                </div>
              )}
              {help === 2 && (
                <div className="note">
                  <small>Your notes, page 3</small>
                  <i style={{ width: "92%" }} /><i style={{ width: "80%" }} />
                  <span><mark>Water moves from a region of higher water concentration to a region of lower one.</mark></span>
                  <i style={{ width: "86%" }} /><i style={{ width: "60%" }} />
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="band">
        <div className="wrap calm">
          <div className="words-end">
            <h2>No rush. <span className="serif">No red crosses.</span></h2>
            <p>A missing point is just an empty box. Try as often as you need.</p>
            <Link href="/signup" className="btn dark">Get started</Link>
          </div>
          <div className="tries">
            <Try name="First try" marks={1} className="try one" />
            <Try name="Second try" marks={3} className="try two" />
          </div>
        </div>
      </section>

      <footer>
        <div className="wrap">
          <span className="brand"><Logo arc="#211e17" />full marks</span>
          <span>Theory practice at your own pace. Marks here are a study guide, not official exam marking.</span>
        </div>
      </footer>
    </>
  );
}


