import { toChapters } from "./chunk";

export const MAX_MB = 30;

/** Reads the PDF in the browser, so the file itself is never uploaded. */
export async function readNotes(file: File) {
  if (file.size > MAX_MB * 1024 * 1024) throw new Error(`Please choose a PDF under ${MAX_MB} MB.`);
  if ((await file.slice(0, 5).text()) !== "%PDF-") throw new Error("That file is not a PDF.");
  // Loaded only when a file is picked, so the page opens quickly.
  const { readPages } = await import("./pdf");
  const pages = await readPages(new Uint8Array(await file.arrayBuffer()));
  return { pageCount: pages.length, chapters: toChapters(pages) };
}
