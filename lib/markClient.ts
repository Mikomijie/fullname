import type { Part, Point, QType, Result } from "./types";

type Ask = { type: QType; question: string; items: string[]; points: Point[]; parts: Part[] };

/** Asks the server to mark an answer. Throws a message the student can read. */
export async function markOnline(ask: Ask): Promise<Result[]> {
  const res = await fetch("/api/mark", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(ask) });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || "Something went wrong. Try again.");
  return body.results as Result[];
}
