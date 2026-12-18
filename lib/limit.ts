import { createHash } from "node:crypto";
import { AiError } from "./llm";

// A free daily allowance for each visitor, so one person cannot use up the AI for everyone.
// The count lives in Supabase (see supabase/usage.sql). It is keyed on a hash of the address, never the address.
// If Supabase is not set up or is slow, nobody is blocked.
export async function allow(req: Request, cost = 1): Promise<void> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return;
  const cap = Number(process.env.PER_VISITOR_DAILY) || 60;
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("x-real-ip") || "unknown";
  const bucket = createHash("sha256").update(`fm|${ip}`).digest("hex").slice(0, 32);
  let used = 0;
  try {
    const res = await fetch(`${url}/rest/v1/rpc/bump_usage`, {
      method: "POST",
      headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ p_bucket: bucket, p_cost: cost }),
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return;
    used = Number(await res.json());
  } catch {
    return;
  }
  if (used > cap) throw new AiError("You have used your free AI turns for today. Lessons and questions you already opened still work. Come back tomorrow.", 429);
}
