// Reading comfort settings. Saved in the browser, and in the account when signed in.
export type Comfort = { size: "normal" | "large" | "larger"; space: "normal" | "roomy"; font: "normal" | "readable"; calm: "off" | "on" };
export const DEFAULT: Comfort = { size: "normal", space: "normal", font: "normal", calm: "off" };
const KEY = "fm:comfort";

export function loadComfort(): Comfort {
  try { return { ...DEFAULT, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { return DEFAULT; }
}

export function applyComfort(c: Comfort) {
  const root = document.documentElement;
  for (const [k, v] of Object.entries(c)) root.dataset[k] = v;
  if (c.font === "readable" && !document.getElementById("fm-readable")) {
    const link = document.createElement("link");
    link.id = "fm-readable";
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Lexend:wght@400;600;700&display=swap";
    document.head.appendChild(link);
  }
}

export function saveComfort(c: Comfort) {
  try { localStorage.setItem(KEY, JSON.stringify(c)); } catch {}
  applyComfort(c);
}
