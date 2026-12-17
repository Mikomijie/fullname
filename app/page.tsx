"use client";
import type { PointerEvent } from "react";
import Link from "next/link";

const HEADLINES = [
  ["Say it", "in your", "own words."],
  ["Write it", "with the", "book shut."],
  ["Find the", "marks you", "missed."],
];

const DEMOS = [
  {
    subject: "Biology", topic: "Osmosis", question: "Explain osmosis.",
    first: "Water moves through a selectively permeable membrane.",
    second: "It goes from where there is more water to where there is less.",
    hint: "which side has more water to begin with?",
    points: ["Water molecules move", "Through a selectively permeable membrane", "From more water to less"],
  },
  {
    subject: "Physics", topic: "Motion", question: "State Newton's first law.",
    first: "A body at rest stays at rest unless a force acts on it.",
    second: "A moving body keeps the same speed in a straight line.",
    hint: "what about a body that is already moving?",
    points: ["A body at rest stays at rest", "Unless an external force acts on it", "A moving body keeps a steady speed in a straight line"],
  },
  {
    subject: "English", topic: "Figures of speech", question: "What is a metaphor?",
    first: "It compares two different things without using like or as.",
    second: "For example: the classroom was an oven.",
    hint: "the question is worth 3 marks. Can you show one?",
    points: ["Compares two different things", "Does not use like or as", "Gives an example that fits"],
  },
];

const STEPS = [
  ["Upload your notes", "Add the PDF your teacher gave you. We split it into chapters, so a long textbook becomes small parts you can finish."],
  ["Answer before we teach", "Each part gives you theory questions. You write what you already know, in your own words."],
  ["See every mark", "Each marking point is its own box. It fills when your answer covers it, and it points to the page in your notes it came from."],
  ["Write it on your own", "With all the marks earned, the hints go away. You write the full answer once more, the way you would in the exam hall."],
];

const WAYS = [
  ["Something you have seen", "A slice of yam left in salty water turns soft. Where did its water go?"],
  ["Smaller steps", "What moves? What does it pass through? Which way does it go?"],
  ["Your own page", "We take you back to the line in your notes that holds the answer."],
];

// Shapes drifting behind the hero: left, top, delay.
const SHAPES = [["3%", "14%", "-1s"], ["46%", "8%", "-5s"], ["92%", "20%", "-3s"], ["40%", "86%", "-7s"]];

// The three cards take turns every 12 seconds. A negative delay sets the order.
const TURN = ["0s", "-24s", "-12s"];

function Logo({ fill = "#211e17", arc = "#f2c14e" }) {
  return (
    <svg aria-hidden="true" width="44" height="44" viewBox="0 0 48 48">
      <path fill={fill} d="M24 2C36.15 2 46 11.4 46 23S36.15 44 24 44c-3.1 0-6-.6-8.7-1.7L4 46l3.2-10.2C4 32.2 2 27.8 2 23 2 11.4 11.85 2 24 2Z" />
      <path fill="none" stroke={arc} strokeWidth="5.5" strokeLinecap="round" d="M17.53 14.10A11 11 0 0 1 30.47 14.10M34.94 21.85A11 11 0 0 1 28.47 33.05M19.53 33.05A11 11 0 0 1 13.06 21.85" />
    </svg>
  );
}

// The marigold glow follows the pointer.
function follow(e: PointerEvent<HTMLDivElement>) {
  const el = e.currentTarget;
  const box = el.getBoundingClientRect();
  el.style.setProperty("--x", `${e.clientX - box.left}px`);
  el.style.setProperty("--y", `${e.clientY - box.top}px`);
}

export default function Landing() {
  return (
    <>
      <div className="top" onPointerMove={follow}>
        <span aria-hidden="true" className="glow" />
        {SHAPES.map(([left, top, animationDelay]) => (
          <span key={left} aria-hidden="true" className="shape" style={{ left, top, animationDelay }} />
        ))}

        <header className="bar">
          <div className="wrap">
            <span className="brand"><Logo />full marks</span>
            <nav className="links">
              <Link href="/try">Log in</Link>
              <Link href="/try" className="btn">Get started</Link>
            </nav>
          </div>
        </header>

        <main className="hero">
          <div className="copy">
            <h1 className="words" aria-label="Say it in your own words.">
              {HEADLINES.map(([a, b, c], i) => (
                <span key={c} aria-hidden="true" style={{ animationDelay: `${i * 4}s` }}>
                  {a}<br />{b}<br /><em>{c}</em>
                </span>
              ))}
            </h1>
            <p>Turn your class notes into theory practice. Write an answer, see the marks you earned, and try again until it is yours.</p>
            <Link href="/try" className="btn big">Get started</Link>
          </div>

          <div className="demo">
            <div className="pills">
              {DEMOS.map((d, i) => <span key={d.subject} className="pill" style={{ animationDelay: TURN[i] }}>{d.subject}</span>)}
            </div>
            <div className="cards">
              {DEMOS.map((d, i) => (
                <article key={d.subject} className="card" style={{ animationDelay: TURN[i] }}>
                  <header><span>{d.subject} &middot; {d.topic}</span><span>Question 1 of 3</span></header>
                  <div className="inside">
                    <h3 className="ask">{d.question}</h3>
                    <div className="answer">
                      <div className="first">{d.first}</div>
                      <div className="second">{d.second}</div>
                    </div>
                    <div className="hint"><strong>Hint:</strong> {d.hint}</div>
                    <div>
                      {d.points.map((point, n) => (
                        <div key={point} className="point">
                          <span className="box"><i className={`m${n + 1}`}>&#10003;</i></span>{point}
                        </div>
                      ))}
                    </div>
                    <div className="done">3 of 3 marks. Now write it without the hint.</div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </main>
      </div>

      <section className="band light">
        <div className="wrap">
          <div className="lead">
            <h2>Theory needs more than <em>reading.</em></h2>
            <p>You can read a chapter three times and still freeze at &quot;explain&quot;. Objective questions give you options to pick from. Theory gives you a blank page. Full Marks is where you practise filling it.</p>
            <p>A chatbot hands you the answer. We ask for yours first, then help you with only the part you missed.</p>
          </div>
          <ol className="steps">
            {STEPS.map(([title, text], i) => <li key={title}><b>{i + 1}</b><h3>{title}</h3><p>{text}</p></li>)}
          </ol>
        </div>
      </section>

      <section className="band teal">
        <div className="wrap pen">
          <div>
            <h2>Pen down <em>first.</em></h2>
            <p>Before any lesson, write what you remember. It can be one line, and it can be wrong. That shows us where to start, so you only study what you are missing.</p>
          </div>
          <div className="photo">
            <img src="/students.webp" alt="Two students working through an exercise book together" />
          </div>
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          <h2>Still stuck? We try <em>another way.</em></h2>
          <div className="ways">
            {WAYS.map(([title, text]) => <div key={title}><h3>{title}</h3><p>{text}</p></div>)}
          </div>
        </div>
      </section>

      <section className="band light">
        <div className="calm">
          <div className="try one" aria-hidden="true">
            <b>First try</b>
            <div className="point"><span className="box"><i>&#10003;</i></span>Water moves</div>
            <div className="point"><span className="box" />Through a membrane</div>
            <div className="point"><span className="box" />More to less</div>
            <strong>1 of 3 marks</strong>
          </div>
          <div className="try two" aria-hidden="true">
            <b>Second try</b>
            <div className="point"><span className="box"><i>&#10003;</i></span>Water moves</div>
            <div className="point"><span className="box"><i>&#10003;</i></span>Through a membrane</div>
            <div className="point"><span className="box"><i>&#10003;</i></span>More to less</div>
            <strong>3 of 3 marks</strong>
          </div>
          <h2>No rush. <em>No red crosses.</em></h2>
          <p>A missing point is just an empty box. Try as often as you need.</p>
          <Link href="/try" className="btn big gold">Get started</Link>
        </div>
      </section>

      <footer>
        <div className="wrap">
          <span className="brand"><Logo fill="#f2c14e" arc="#211e17" />full marks</span>
          <p>Theory practice at your own pace. Marks here are a study guide, not official exam marking.</p>
        </div>
      </footer>
    </>
  );
}

