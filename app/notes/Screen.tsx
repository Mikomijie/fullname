"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "../../lib/supabase/client";
import { account } from "../Sync";
import ComfortPanel from "./Comfort";

const LINKS = [
  { href: "/try", label: "Add notes", icon: "M12 5v14M5 12h14" },
  { href: "/notes", label: "Your notes", icon: "M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h7" },
];

/** The menu and column shared by the study screens. A side menu on laptops, a bottom bar on phones. */
export default function Screen({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    createClient()?.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
  }, []);
  async function leave() {
    await account.leave();
    await createClient()?.auth.signOut();
    window.location.href = "/";
  }
  return (
    <div className="study app">
      <header><Link href="/" className="brand">full marks</Link></header>
      <nav aria-label="Main" className="menu">
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} aria-current={path === l.href || (l.href === "/notes" && path.startsWith("/notes")) ? "page" : undefined}>
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d={l.icon} /></svg>
            {l.label}
          </Link>
        ))}
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7V5h16v2M12 5v14M9 19h6" /></svg>
          Comfort
        </button>
        {signedIn && (
          <button type="button" onClick={leave}>
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M9 4H5v16h4M16 8l4 4-4 4M20 12H9" /></svg>
            Log out
          </button>
        )}
      </nav>
      {open && <ComfortPanel onClose={() => setOpen(false)} />}
      <main>{children}</main>
    </div>
  );
}

export function Missing() {
  return (
    <section className="study-card">
      <h1>Those notes are not here</h1>
      <p>Add the PDF again to carry on.</p>
      <Link href="/try" className="btn dark">Add notes</Link>
    </section>
  );
}
