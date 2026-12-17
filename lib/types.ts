export type Page = { page: number; text: string };
export type Chunk = { id: string; pages: Page[] };
export type Chapter = { id: string; title: string; fromPage: number; toPage: number; chunks: Chunk[] };
export type Point = { point: string; quote: string; page: number };
export type Question = { question: string; command: string; points: Point[] };
export type Idea = { title: string; plain: string; simpler: string; example: string; quote: string; page: number };
