export type Page = { page: number; text: string; heads?: { text: string; ratio: number }[] };
export type Chunk = { id: string; title?: string; pages: Page[] };
export type Chapter = { id: string; title: string; fromPage: number; toPage: number; chunks: Chunk[] };
export type Point = { point: string; quote: string; page: number; item?: number };

// The kinds of exam question. The AI picks the ones an examiner of the subject would set.
export type QType = "define" | "explain" | "describe" | "steps" | "compare" | "each" | "numeric";
export type Question = {
  type: QType;
  command: string; // the command word, such as State or Compare
  question: string;
  hint: string; // one line on how to answer
  marks: number;
  items: string[]; // each: the things to answer. compare: the things compared
  pick: number; // each: how many items the student answers
  points: Point[];
  numeric?: { unit: string; answer: number; working: string }; // worked out by code, never by the AI
};
export type Passage = {
  page: number; text: string; plain: string; simpler: string; steps: string[]; example: string;
  word: string; meaning: string; question: string; points: Point[];
};
export type Lesson = { passages: Passage[]; recap: string[] };

export type Part = { label: string; text: string };
export type Result = { state: "ok" | "order" | "missed"; said: string };
