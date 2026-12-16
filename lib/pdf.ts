import { extractText, getDocumentProxy } from "unpdf";
import type { Page } from "./types";

export async function readPages(bytes: Uint8Array): Promise<Page[]> {
  const pdf = await getDocumentProxy(bytes);
  if (pdf.numPages > 150) throw new Error("Please upload 150 pages or fewer.");
  const { text } = await extractText(pdf, { mergePages: false });
  return text.map((t, i) => ({ page: i + 1, text: t.replace(/[ \t]+/g, " ").trim() }));
}
