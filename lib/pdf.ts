import { getDocumentProxy } from "unpdf";
import type { Page } from "./types";

export async function readPages(bytes: Uint8Array): Promise<Page[]> {
  const pdf = await getDocumentProxy(bytes);
  if (pdf.numPages > 150) throw new Error("Please upload 150 pages or fewer.");

  // Each line of text is kept with its letter height, which is how headings are found.
  const pages: { text: string; size: number }[][] = [];
  const weight = new Map<number, number>();
  for (let n = 1; n <= pdf.numPages; n++) {
    const content = await (await pdf.getPage(n)).getTextContent();
    const lines: { text: string; size: number }[] = [];
    let text = "";
    let size = 0;
    const end = () => {
      const clean = text.replace(/\s+/g, " ").trim();
      if (clean) {
        lines.push({ text: clean, size });
        weight.set(size, (weight.get(size) ?? 0) + clean.length);
      }
      text = "";
      size = 0;
    };
    for (const item of content.items) {
      if (!("str" in item)) continue;
      text += item.str;
      if (item.str.trim()) size = Math.max(size, Math.round(item.height));
      if (item.hasEOL) end();
    }
    end();
    pages.push(lines);
  }

  // The size with the most letters is the ordinary text.
  const body = [...weight].sort((a, b) => b[1] - a[1])[0]?.[0] || 1;
  return pages.map((lines, i) => ({
    page: i + 1,
    text: lines.map((l) => l.text).join("\n"),
    heads: lines.filter((l) => l.size >= body * 1.15 || (l.size > body && l.text.length < 40)).map((l) => ({ text: l.text, ratio: l.size / body })),
  }));
}
