import { z } from "zod";
import { AiError } from "../../../lib/llm";
import { allow } from "../../../lib/limit";
import { markParts } from "../../../lib/mark";

export const maxDuration = 120;

const Body = z.object({
  type: z.enum(["define", "explain", "describe", "steps", "compare", "each", "numeric"]),
  question: z.string().min(1).max(600),
  items: z.array(z.string().max(200)).max(12),
  points: z.array(z.object({ point: z.string().max(400), quote: z.string().max(600), page: z.number(), item: z.number().int().optional() })).min(1).max(12),
  parts: z.array(z.object({ label: z.string().max(200), text: z.string().trim().min(1).max(2000) })).min(1).max(12),
});

export async function POST(req: Request) {
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Write an answer of up to 2000 characters in each box." }, { status: 400 });
  try {
    await allow(req, 1);
    const { parts, ...question } = body.data;
    return Response.json({ results: await markParts(question, parts) });
  } catch (e) {
    const status = e instanceof AiError ? e.status : 502;
    const error = e instanceof AiError ? e.message : "The marking did not work. Try again.";
    return Response.json({ error }, { status });
  }
}
