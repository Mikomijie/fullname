import { z } from "zod";
import { AiError } from "../../../lib/llm";
import { markAnswer } from "../../../lib/mark";

export const maxDuration = 120;

const Body = z.object({
  question: z.string().min(1).max(600),
  points: z.array(z.object({ point: z.string().max(400), quote: z.string().max(600), page: z.number() })).min(1).max(8),
  answer: z.string().trim().min(1).max(2000),
});

export async function POST(req: Request) {
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Write an answer of up to 2000 characters." }, { status: 400 });
  try {
    const { question, points, answer } = body.data;
    return Response.json({ covered: await markAnswer(question, points, answer) });
  } catch (e) {
    const status = e instanceof AiError ? e.status : 502;
    const error = e instanceof AiError ? e.message : "The marking did not work. Try again.";
    return Response.json({ error }, { status });
  }
}
