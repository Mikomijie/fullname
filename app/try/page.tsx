"use client";
// A plain page to test uploading. The real screens replace it.
import { useState } from "react";
import type { Chapter } from "../../lib/types";

export default function Home() {
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [message, setMessage] = useState("");

  async function upload(file: File) {
    setMessage("Reading your PDF...");
    setChapters([]);
    const form = new FormData();
    form.set("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: form });
    const body = await res.json().catch(() => ({ error: "Something went wrong." }));
    if (!res.ok) return setMessage(body.error);
    setMessage(`${body.pageCount} pages, ${body.chapters.length} chapters`);
    setChapters(body.chapters);
  }

  return (
    <main className="plain">
      <h1>Full Marks</h1>
      <input type="file" accept="application/pdf" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
      <p>{message}</p>
      <ul>
        {chapters.map((c) => (
          <li key={c.id}>{c.title} (pages {c.fromPage}-{c.toPage}, {c.chunks.length} parts)</li>
        ))}
      </ul>
    </main>
  );
}
