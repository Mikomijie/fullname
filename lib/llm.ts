// All AI calls go through here. Server only: it reads the secret Groq key.
const URL = "https://api.groq.com/openai/v1/chat/completions";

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
  maxTokens?: number; model?: string;
};

export async function askJson<T>({ system, user, name, schema, maxTokens = 2500, model }: Ask): Promise<T> {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new AiError("GROQ_API_KEY is missing from .env.local", 500);

  const request = JSON.stringify({
    model: model || process.env.GROQ_MODEL || "openai/gpt-oss-120b",
    messages: [{ role: "system", content: system }, { role: "user", content: user }],
    max_completion_tokens: maxTokens,
    reasoning_effort: "low",
    include_reasoning: false,
    response_format: { type: "json_schema", json_schema: { name, strict: true, schema } },
  });

  // Two tries at most. The second only happens for problems that can pass.
  for (let attempt = 1; ; attempt++) {
    const last = attempt === 2;
    let res: Response;
    try {
      res = await fetch(URL, {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: request,
        signal: AbortSignal.timeout(45_000),
      });
    } catch {
      if (!last) continue;
      throw new AiError("The AI took too long to reply. Try again.", 504);
    }

    const body = await res.json().catch(() => null);

    if (!res.ok) {
      const detail: string = body?.error?.message ?? "";
      if (res.status === 429) {
        const wait = Number(res.headers.get("retry-after")) || 60;
        const daily = /\((TPD|RPD)\)/.test(detail);
        if (!daily && wait <= 30 && !last) {
          await new Promise((done) => setTimeout(done, wait * 1000));
          continue;
        }
        throw new AiError(daily ? "Today's free AI limit is used up. Saved questions still work." : "The AI is busy. Wait a minute and try again.", 429);
      }
      if (res.status === 413) throw new AiError("That section is too long for the AI.", 413);
      if ((res.status >= 500 || body?.error?.code === "json_validate_failed") && !last) continue;
      if (res.status === 401) throw new AiError("Groq rejected the API key. Check .env.local.", 500);
      console.error("Groq error", res.status, detail);
      throw new AiError("The AI could not answer. Try again.");
    }

    const choice = body?.choices?.[0];
    if (choice?.finish_reason === "length") throw new AiError("The AI reply was cut off. Try a shorter section.");
    try {
      return JSON.parse(choice.message.content) as T;
    } catch {
      if (!last) continue;
      throw new AiError("The AI sent a reply we could not read. Try again.");
    }
  }
}

