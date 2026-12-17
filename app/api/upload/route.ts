import { toChapters } from "../../../lib/chunk";
import { readPages } from "../../../lib/pdf";

export async function POST(req: Request) {
  try {
    const file = (await req.formData()).get("file");
    if (!(file instanceof File)) throw new Error("Choose a PDF file.");
    if (file.size > 4 * 1024 * 1024) throw new Error("Please upload a PDF under 4 MB.");
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (new TextDecoder().decode(bytes.slice(0, 5)) !== "%PDF-") throw new Error("That file is not a PDF.");
    const pages = await readPages(bytes);
    return Response.json({ pageCount: pages.length, chapters: toChapters(pages) });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
