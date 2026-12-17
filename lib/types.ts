export type Page = { page: number; text: string; heads?: { text: string; ratio: number }[] };
export type Chunk = { id: string; title?: string; pages: Page[] };
export type Chapter = { id: string; title: string; fromPage: number; toPage: number; chunks: Chunk[] };
export type Point = { point: string; quote: string; page: number };
export type Question = { question: string; command: string; points: Point[] };
export type Passage = {
  page: number; text: string; plain: string; word: string; meaning: string;
  question: string; options: string[]; answer: number; example: string;
};
export type Lesson = { passages: Passage[]; recap: string[] };
