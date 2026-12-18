// A small safe calculator for questions with numbers. It never uses eval.
// The AI writes the formula, our code works out the answer.
const FUNCTIONS: Record<string, (x: number) => number> = { sqrt: Math.sqrt, abs: Math.abs, ln: Math.log, log: Math.log10 };

export function calc(expression: string, vars: Record<string, number>): number {
  const flat = expression.replace(/\*\*/g, "^").replace(/\u00d7/g, "*");
  const tokens = flat.match(/\d+\.?\d*(?:e[+-]?\d+)?|[a-z_][a-z_0-9]*|[-+*/^(),]/gi) ?? [];
  if (tokens.join("").length !== flat.replace(/\s+/g, "").length) throw new Error("bad formula");
  let at = 0;
  const peek = () => tokens[at];
  const take = () => tokens[at++];

  function atom(): number {
    const t = take();
    if (t === undefined) throw new Error("bad formula");
    if (t === "(") { const v = sum(); if (take() !== ")") throw new Error("bad formula"); return v; }
    if (/^\d/.test(t)) return Number(t);
    if (t in FUNCTIONS && peek() === "(") { take(); const v = sum(); if (take() !== ")") throw new Error("bad formula"); return FUNCTIONS[t](v); }
    if (Object.prototype.hasOwnProperty.call(vars, t)) return vars[t];
    throw new Error("unknown name " + t);
  }
  function power(): number { const base = atom(); if (peek() === "^") { take(); return Math.pow(base, unary()); } return base; }
  function unary(): number { if (peek() === "-") { take(); return -unary(); } return power(); }
  function product(): number { let v = unary(); while (peek() === "*" || peek() === "/") v = take() === "*" ? v * unary() : v / unary(); return v; }
  function sum(): number { let v = product(); while (peek() === "+" || peek() === "-") v = take() === "+" ? v + product() : v - product(); return v; }

  const value = sum();
  if (at !== tokens.length || !Number.isFinite(value)) throw new Error("bad formula");
  return value;
}

/** The first number in what the student typed, so "71 m/s" and "1,200" both work. */
export function readNumber(text: string): number | null {
  const m = text.replace(/\s+/g, "").match(/-?\d[\d,]*\.?\d*(?:e[+-]?\d+)?|-?\.\d+/i);
  if (!m) return null;
  const n = Number(m[0].replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
}

/** Close enough to count: within half a percent, to allow for rounding. */
export function closeEnough(given: number, right: number): boolean {
  return Math.abs(given - right) <= Math.max(0.005, Math.abs(right) * 0.005);
}

/** "3 x 5 + 8 x 7 = 71", made by code from the formula and the numbers in the question. */
export function working(expression: string, vars: Record<string, number>, answer: number): string {
  const filled = expression.replace(/[a-z_][a-z_0-9]*/gi, (n) => (n in vars ? String(vars[n]) : n)).replace(/\*\*/g, "^").replace(/\*/g, " x ").replace(/\//g, " / ");
  return `${filled.replace(/\s+/g, " ").trim()} = ${Number(answer.toPrecision(10))}`;
}
