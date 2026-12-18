import { z } from "zod";
import { generateQuestions } from "../../../lib/generate";
import { allow } from "../../../lib/limit";
import { AiError } from "../../../lib/llm";

export const maxDuration = 120;

const Body = z.object({
  chunk: z.object({
    id: z.string(),
    pages: z.array(z.object({ page: z.number(), text: z.string() })).min(1).max(40),
  }),
  past: z.string().max(10000).optional(),
});

export async function POST(req: Request) {
  try {
    const { chunk, past } = Body.parse(await req.json());
    await allow(req, 1);
    if (chunk.pages.reduce((n, p) => n + p.text.length, 0) > 9000) throw new AiError("That section is too long.", 413);
    return Response.json({ questions: await generateQuestions(chunk, past) });
  } catch (e) {
    const status = e instanceof AiError ? e.status : 400;
    return Response.json({ error: (e as Error).message }, { status });
  }
}
