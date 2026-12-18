import { z } from "zod";
import { AiError } from "../../../lib/llm";
import { allow } from "../../../lib/limit";
import { readPaper } from "../../../lib/vision";

export const maxDuration = 60;

const Body = z.object({
  images: z.array(z.string().max(1_500_000).regex(/^data:image\/(jpeg|png|webp);base64,/)).min(1).max(3),
});

export async function POST(req: Request) {
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Send up to 3 photos at a time, each under 1 MB." }, { status: 400 });
  try {
    await allow(req, 1);
    return Response.json({ text: await readPaper(body.data.images) });
  } catch (e) {
    const status = e instanceof AiError ? e.status : 502;
    return Response.json({ error: e instanceof AiError ? e.message : "The photos could not be read. Try again." }, { status });
  }
}
