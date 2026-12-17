import { z } from "zod";
import { AiError } from "../../../lib/llm";
import { teachChunk } from "../../../lib/teach";

export const maxDuration = 120;

const Body = z.object({
  chunk: z.object({
    id: z.string().max(40),
    pages: z.array(z.object({ page: z.number(), text: z.string().max(8000) })).min(1).max(60),
  }),
});

export async function POST(req: Request) {
  const body = Body.safeParse(await req.json().catch(() => null));
  const size = body.success ? body.data.chunk.pages.reduce((n, p) => n + p.text.length, 0) : 0;
  if (!body.success || size > 9000) return Response.json({ error: "That part of the notes could not be read." }, { status: 400 });
  try {
    return Response.json({ ideas: await teachChunk(body.data.chunk) });
  } catch (e) {
    const status = e instanceof AiError ? e.status : 502;
    const error = e instanceof AiError ? e.message : "The lesson did not load. Try again.";
    return Response.json({ error }, { status });
  }
}
