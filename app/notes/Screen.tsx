"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/try", label: "Add notes", icon: "M12 5v14M5 12h14" },
  { href: "/notes", label: "Your notes", icon: "M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h7" },
];

/** The menu and column shared by the study screens. A side menu on laptops, a bottom bar on phones. */
export default function Screen({ children }: { children: React.ReactNode }) {
  const path = usePathname();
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
      </nav>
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
