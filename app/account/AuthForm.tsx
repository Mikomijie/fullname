"use client";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { createClient } from "../../lib/supabase/client";

const LEVELS = ["Secondary school", "University", "On my own"];

// One form for both screens: signup is true on "Get started".
export default function AuthForm({ signup }: { signup: boolean }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [level, setLevel] = useState(LEVELS[0]);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [user, setUser] = useState("");

  useEffect(() => {
    createClient()?.auth.getUser().then(({ data }) => setUser(data.user?.email ?? ""));
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase) return setMessage("Sign-in isn't set up yet.");
    setBusy(true);
    setMessage("");
    const { data, error } = signup
      ? await supabase.auth.signUp({ email, password, options: { data: { name, level } } })
      : await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) return setMessage(error.message);
    if (!data.session) return setMessage("We couldn't sign you in. That email may already have an account.");
    window.location.assign(data.user?.user_metadata?.onboarded ? "/try" : "/welcome");
  }

  async function signOut() {
    await createClient()?.auth.signOut();
    setUser("");
  }

  return (
    <div className="auth">
      <div className="auth-side">
        <Link href="/" className="brand">
          <svg aria-hidden="true" width="40" height="40" viewBox="0 0 48 48">
            <path fill="#f2c14e" d="M24 2C36.15 2 46 11.4 46 23S36.15 44 24 44c-3.1 0-6-.6-8.7-1.7L4 46l3.2-10.2C4 32.2 2 27.8 2 23 2 11.4 11.85 2 24 2Z" />
            <path fill="none" stroke="#0a3538" strokeWidth="5.5" strokeLinecap="round" d="M17.53 14.10A11 11 0 0 1 30.47 14.10M34.94 21.85A11 11 0 0 1 28.47 33.05M19.53 33.05A11 11 0 0 1 13.06 21.85" />
          </svg>
          full marks
        </Link>
        <h2>Keep your place. <span className="serif">Come back anytime.</span></h2>
        <div className="stack saved" aria-hidden="true">
          <i className="back1" /><i className="back2" />
          <div className="saved-card">
            <header><span>Biology, Osmosis</span><span>2 of 3 marks</span></header>
            <b>Explain osmosis.</b>
            <div className="point"><i className="tick">&#10003;</i>Water molecules move</div>
            <div className="point"><i className="tick">&#10003;</i>From more water to less</div>
            <div className="point"><i className="empty" />One point still to find</div>
          </div>
        </div>
      </div>

      <main className="auth-main">
        <div className="auth-form">
          {user ? (
            <>
              <h1>You're signed in.</h1>
              <p>{user}</p>
              <Link href="/try" className="btn dark">Continue</Link>
              <button type="button" className="btn outline" onClick={signOut}>Sign out</button>
            </>
          ) : (
            <>
              <h1>{signup ? "Create your account" : "Log in"}</h1>
              <p>{signup ? "A few details, then your first upload." : "Welcome back. Carry on where you stopped."}</p>
              <form onSubmit={submit}>
                {signup && (
                  <>
                    <label htmlFor="name">First name</label>
                    <input id="name" required autoComplete="given-name" placeholder="What should we call you?" value={name} onChange={(e) => setName(e.target.value)} />
                  </>
                )}
                <label htmlFor="email">Email address</label>
                <input id="email" type="email" required autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
                <div className="label-row">
                  <label htmlFor="password">Password</label>
                  <button type="button" onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</button>
                </div>
                <input id="password" type={show ? "text" : "password"} required minLength={signup ? 8 : undefined} autoComplete={signup ? "new-password" : "current-password"} placeholder={signup ? "At least 8 characters" : "Your password"} value={password} onChange={(e) => setPassword(e.target.value)} />
                {signup && (
                  <fieldset>
                    <legend>I am studying in</legend>
                    {LEVELS.map((l) => (
                      <button key={l} type="button" aria-pressed={level === l} onClick={() => setLevel(l)}>{l}</button>
                    ))}
                  </fieldset>
                )}
                <button type="submit" className="btn dark" disabled={busy}>{busy ? "One moment..." : signup ? "Create account" : "Log in"}</button>
              </form>
              <p role="alert" className="problem">{message}</p>
              <div className="switch">
                {signup ? "Already have an account?" : "New here?"}
                <Link href={signup ? "/login" : "/signup"}>{signup ? "Log in" : "Create an account"}</Link>
              </div>
              <Link href="/try" className="guest">Try it without an account</Link>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

