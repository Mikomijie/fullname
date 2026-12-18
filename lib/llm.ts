// All AI calls go through here. Server only: it reads the secret keys.
// One request tries each model in turn. A model that is out for the day, or busy this minute,
// is passed over so the next one answers. Every model has its own free allowance.
const GROQ = "https://api.groq.com/openai/v1/chat/completions";

export class AiError extends Error {
  status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.status = status;
  }
}

type Ask = {
  system: string;
  user: string;
  name: string; // a short name for the reply shape
  schema: object; // strict JSON schema: every field required, additionalProperties false
  maxTokens?: number;
  kind?: "write" | "mark"; // which list of models to try. Marking starts on the smaller model.
  model?: string; // optional: try this one first
};

type Target = { url: string; key: string; model: string; groq: boolean };

const WRITE = ["openai/gpt-oss-120b", "qwen/qwen3.8-27b", "openai/gpt-oss-20b"];
const MARK = ["openai/gpt-oss-20b", "openai/gpt-oss-120b", "qwen/qwen3.8-27b"];
const list = (s?: string) => (s ?? "").split(",").map((m) => m.trim()).filter(Boolean);

/** The models to try, in order. GROQ_MODELS or GROQ_MARK_MODELS put your own first. LLM2_* adds a second provider. */
export function targets(kind: "write" | "mark", first?: string): Target[] {
  const own = kind === "mark" ? list(process.env.GROQ_MARK_MODELS || process.env.GROQ_MARK_MODEL) : list(process.env.GROQ_MODELS || process.env.GROQ_MODEL);
  const names = [...new Set([...(first ? [first] : []), ...own, ...(kind === "mark" ? MARK : WRITE)])];
  const out: Target[] = [];
  const groq = process.env.GROQ_API_KEY;
  if (groq) for (const model of names) out.push({ url: GROQ, key: groq, model, groq: true });
  const key2 = process.env.LLM2_KEY;
  if (key2) {
    const url = process.env.LLM2_URL || "https://api.cerebras.ai/v1/chat/completions";
    for (const model of list(process.env.LLM2_MODELS || "qwen-3.8-27b,gpt-oss-120b")) out.push({ url, key: key2, model, groq: false });
  }
  return out;
}

// Models found to be out for the day, and until when we skip them. Saves calls that would only fail.
const spent = new Map<string, number>();
const COOLDOWN = 30 * 60_000;
const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));

type Outcome<T> = { done: T } | { next: "daily" | "busy" | "cut" | "bad" };

function request(t: Target, a: Ask, extras: boolean) {
  const reasoning = !extras ? {} : /^openai\/gpt-oss/.test(t.model) ? { reasoning_effort: "low", include_reasoning: false } : t.groq ? { reasoning_format: "hidden" } : {};
  return JSON.stringify({
    model: t.model,
    messages: [{ role: "system", content: a.system }, { role: "user", content: a.user }],
    max_completion_tokens: a.maxTokens ?? 2500,
    ...reasoning,
    response_format: { type: "json_schema", json_schema: { name: a.name, strict: true, schema: a.schema } },
  });
}

async function tryModel<T>(t: Target, a: Ask, lastChance: boolean, deadline: number): Promise<Outcome<T>> {
  let extras = true;
  for (let attempt = 1; attempt <= 3; attempt++) {
    if (Date.now() > deadline) return { next: "busy" };
    let res: Response;
    try {
      res = await fetch(t.url, {
        method: "POST",
        headers: { Authorization: `Bearer ${t.key}`, "Content-Type": "application/json" },
        body: request(t, a, extras),
        signal: AbortSignal.timeout(40_000),
      });
    } catch {
      if (attempt < 2) continue;
      return { next: "busy" };
    }

    const body = await res.json().catch(() => null);
    if (!res.ok) {
      const detail: string = body?.error?.message ?? "";
      const code: string = body?.error?.code ?? "";
      if (res.status === 429) {
        if (/\((TPD|RPD)\)|per day/i.test(detail)) {
          spent.set(t.url + t.model, Date.now() + COOLDOWN);
          return { next: "daily" };
        }
        const said = /try again in ([\d.]+)\s*(ms|s|m)\b/i.exec(detail);
        const wait = Number(res.headers.get("retry-after")) || (said ? Number(said[1]) * (said[2] === "ms" ? 0.001 : said[2] === "m" ? 60 : 1) : 20);
        // A short wait is only worth it when there is no other model to move to.
        if (lastChance && wait <= 25 && attempt < 3) { await sleep(Math.ceil(wait) * 1000 + 300); continue; }
        return { next: "busy" };
      }
      if (res.status === 401) throw new AiError("The AI key was rejected. Check the key in the settings.", 500);
      if (res.status === 413) throw new AiError("That section is too long for the AI.", 413);
      if (res.status === 400 && extras && /reason/i.test(detail)) { extras = false; continue; }
      if (code === "json_validate_failed" || res.status >= 500) { if (attempt < 2) continue; return { next: "bad" }; }
      console.error("AI error", t.model, res.status, detail.slice(0, 200));
      return { next: "bad" }; // a model that is not on this account, or cannot do this
    }

    const choice = body?.choices?.[0];
    if (choice?.finish_reason === "length") return { next: "cut" };
    try {
      return { done: JSON.parse(choice.message.content) as T };
    } catch {
      if (attempt < 2) continue;
      return { next: "bad" };
    }
  }
  return { next: "bad" };
}

export async function askJson<T>(a: Ask): Promise<T> {
  const all = targets(a.kind ?? "write", a.model);
  if (!all.length) throw new AiError("GROQ_API_KEY is missing from the settings", 500);
  const now = Date.now();
  const fresh = all.filter((t) => (spent.get(t.url + t.model) ?? 0) < now);
  const order = fresh.length ? fresh : all; // every one looked spent: ask anyway, the cooldown may be over
  const deadline = now + 100_000;
  const seen = new Set<string>();
  for (let i = 0; i < order.length; i++) {
    const out = await tryModel<T>(order[i], a, i === order.length - 1, deadline);
    if ("done" in out) return out.done;
    seen.add(out.next);
  }
  if (seen.has("busy")) throw new AiError("The AI is busy. Wait a minute and try again.", 429);
  if (seen.has("daily")) throw new AiError("Today's free AI limit is used up. Saved lessons and questions still work.", 429);
  if (seen.has("cut")) throw new AiError("The AI reply was cut off. Try a shorter section.");
  throw new AiError("The AI could not answer. Try again.");
}
