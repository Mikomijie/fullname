"use client";
import { useEffect, useRef, useState } from "react";

const MAX_PHOTOS = 5;
const MAX_TEXT = 10000;

type Photo = { id: number; url: string; state: "waiting" | "reading" | "read" | "failed"; text: string; note: string };

/** A photo, made small enough to send: at most 1280 px wide and tall, as a JPEG. */
async function shrink(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.7);
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const LABEL = { waiting: "Waiting", reading: "Reading...", read: "Read", failed: "Could not read" };

async function send(image: string): Promise<string> {
  const res = await fetch("/api/past", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ images: [image] }) });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(body.error || "The photo could not be read. Try again."), { status: res.status });
  return String(body.text ?? "");
}

// Past papers, as photos (up to 5). We read the questions off them so new ones can match the lecturer's style.
export default function PastPapers({ storageKey }: { storageKey: string }) {
  const [text, setText] = useState("");
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [message, setMessage] = useState("");
  const files = useRef(new Map<number, File>());
  const queue = useRef<number[]>([]);
  const running = useRef(false);
  const counter = useRef(1);
  const textRef = useRef("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey) ?? "";
      textRef.current = saved;
      setText(saved);
    } catch {}
  }, [storageKey]);

  function save(value: string) {
    textRef.current = value;
    setText(value);
    try { localStorage.setItem(storageKey, value.slice(0, MAX_TEXT)); } catch {}
  }

  const patch = (id: number, change: Partial<Photo>) => setPhotos((all) => all.map((p) => (p.id === id ? { ...p, ...change } : p)));

  async function readOne(id: number) {
    const file = files.current.get(id);
    if (!file) return;
    patch(id, { state: "reading", note: "" });
    try {
      const image = await shrink(file);
      let got = "";
      for (let attempt = 0; ; attempt++) {
        try {
          got = await send(image);
          break;
        } catch (e) {
          const err = e as { status?: number; message: string };
          if (err.status !== 429 || attempt >= 4) throw e;
          const m = /try again in ([\d.]+)\s*(ms|s|m)\b/i.exec(err.message);
          const secs = m ? Math.ceil(parseFloat(m[1]) * (m[2] === "ms" ? 0.001 : m[2].toLowerCase() === "m" ? 60 : 1)) + 2 : 20;
          for (let left = Math.min(Math.max(secs, 8), 65); left > 0; left--) {
            patch(id, { note: "The AI needs a short rest. Trying again in " + left + " seconds." });
            await wait(1000);
          }
          patch(id, { note: "" });
        }
      }
      if (!files.current.has(id)) return; // removed while it was being read
      patch(id, { state: "read", text: got, note: "" });
      save([textRef.current, got].filter(Boolean).join("\n\n"));
    } catch (e) {
      patch(id, { state: "failed", note: (e as Error).message });
    }
  }

  async function pump() {
    if (running.current) return;
    running.current = true;
    while (queue.current.length) await readOne(queue.current.shift()!);
    running.current = false;
  }

  function add(list: File[]) {
    const images = list.filter((f) => f.type.startsWith("image/"));
    if (!images.length) return setMessage("Choose photos of the paper. A typed PDF will not work here.");
    const take = images.slice(0, Math.max(0, MAX_PHOTOS - photos.length));
    setMessage(images.length > take.length ? `Only ${MAX_PHOTOS} photos at a time. Remove one to add another.` : "");
    const fresh: Photo[] = take.map((f) => {
      const id = counter.current++;
      files.current.set(id, f);
      queue.current.push(id);
      return { id, url: URL.createObjectURL(f), state: "waiting", text: "", note: "" };
    });
    setPhotos((all) => [...all, ...fresh]);
    pump();
  }

  function retry(id: number) {
    patch(id, { state: "waiting", note: "" });
    queue.current.push(id);
    pump();
  }

  function remove(id: number) {
    const gone = photos.find((p) => p.id === id);
    if (!gone) return;
    files.current.delete(id);
    queue.current = queue.current.filter((x) => x !== id);
    URL.revokeObjectURL(gone.url);
    setPhotos((all) => all.filter((p) => p.id !== id));
    if (gone.text) save(textRef.current.replace(gone.text, "").trim());
  }

  function clearAll() {
    photos.forEach((p) => URL.revokeObjectURL(p.url));
    files.current.clear();
    queue.current = [];
    setPhotos([]);
    save("");
    setMessage("");
  }

  const reading = photos.some((p) => p.state === "waiting" || p.state === "reading");
  const done = photos.filter((p) => p.state === "read").length;
  const full = photos.length >= MAX_PHOTOS;
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const count = lines.filter((l) => /^(question|q)\s*\d|^\d+[.)]\s/i.test(l)).length;
  const preview = lines.slice(0, 3).map((l) => (l.length > 110 ? l.slice(0, 110) + "..." : l));

  return (
    <div className="qm-field">
      <h2>Make questions sound like your lecturer</h2>
      <p className="study-hint">Optional. Add photos of past papers (up to {MAX_PHOTOS}) and your questions are written in the same style.</p>

      {photos.length > 0 && (
        <ul className="pp-grid">
          {photos.map((p, i) => (
            <li key={p.id} className="pp-item" data-s={p.state}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt={`Photo ${i + 1} of a past paper`} />
              <span className="pp-state" role="status">{LABEL[p.state]}</span>
              {p.state === "failed" && <button type="button" className="study-link" onClick={() => retry(p.id)}>Try again</button>}
              <button type="button" className="pp-x" aria-label={`Remove photo ${i + 1}`} onClick={() => remove(p.id)}>x</button>
            </li>
          ))}
        </ul>
      )}
      {photos.some((p) => p.note) && <p className="study-hint" role="status">{photos.find((p) => p.note)?.note}</p>}

      <div className="pp-actions">
        <label className="btn light qm-upload" aria-disabled={full}>
          {full ? `${MAX_PHOTOS} of ${MAX_PHOTOS} photos added` : photos.length ? `Add more photos (${photos.length} of ${MAX_PHOTOS})` : "Add photos"}
          <input type="file" accept="image/*" multiple disabled={full} onChange={(e) => { const list = Array.from(e.target.files ?? []); e.target.value = ""; if (list.length) add(list); }} />
        </label>
        <span className="study-hint">The photos are not kept. Only the questions are, on this device.</span>
      </div>
      {message && <p className="study-hint" role="status">{message}</p>}

      {text && !reading && (
        <div className="pp-done" role="status">
          <b>{done ? `Done. ${done} ${done === 1 ? "paper" : "papers"} read` : "Past questions saved"}{count ? `, ${count} questions found.` : "."}</b>
          <span>Your questions for this PDF will now be written in the same style. Nothing more to do here. Press Start chapter 1 when you are ready.</span>
          <ul>{preview.map((l, i) => <li key={i}>{l}</li>)}</ul>
        </div>
      )}
      {text && !reading && (
        <details className="pp-text">
          <summary>Fix anything read wrongly</summary>
          <textarea aria-label="Past exam questions" rows={7} maxLength={MAX_TEXT} value={text} onChange={(e) => save(e.target.value)} />
          <button type="button" className="study-link" onClick={clearAll}>Remove all past questions</button>
        </details>
      )}
    </div>
  );
}


