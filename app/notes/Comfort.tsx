"use client";
import { useEffect, useState } from "react";
import { applyComfort, DEFAULT, loadComfort, saveComfort, type Comfort } from "../../lib/comfort";

const GROUPS: { key: keyof Comfort; label: string; options: [string, string][] }[] = [
  { key: "size", label: "Text size", options: [["normal", "Normal"], ["large", "Large"], ["larger", "Larger"]] },
  { key: "space", label: "Spacing between lines", options: [["normal", "Normal"], ["roomy", "Roomy"]] },
  { key: "font", label: "Easier-to-read letters", options: [["normal", "Off"], ["readable", "On"]] },
  { key: "calm", label: "Stop all movement", options: [["off", "Off"], ["on", "On"]] },
];

/** A panel for learners who find reading hard: larger text, more space, clearer letters, no movement. */
export default function ComfortPanel({ onClose }: { onClose: () => void }) {
  const [c, setC] = useState<Comfort>(DEFAULT);
  useEffect(() => setC(loadComfort()), []);
  const set = (key: keyof Comfort, value: string) => {
    const next = { ...c, [key]: value } as Comfort;
    setC(next);
    saveComfort(next);
  };
  return (
    <section className="cf-panel" role="dialog" aria-label="Reading comfort">
      <div className="cf-head">
        <b>Reading comfort</b>
        <button type="button" className="study-link" onClick={onClose}>Done</button>
      </div>
      {GROUPS.map((g) => (
        <div key={g.key} className="cf-group" role="group" aria-label={g.label}>
          <span>{g.label}</span>
          <div>
            {g.options.map(([value, label]) => (
              <button key={value} type="button" aria-pressed={c[g.key] === value} onClick={() => set(g.key, value)}>{label}</button>
            ))}
          </div>
        </div>
      ))}
      <button type="button" className="study-link" onClick={() => { setC(DEFAULT); saveComfort(DEFAULT); applyComfort(DEFAULT); }}>Put everything back</button>
    </section>
  );
}
