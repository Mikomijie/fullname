// Practice questions for the first screen. Marked in the browser, so no AI is used.
type Point = [text: string, match: RegExp];
export type Question = { topic: string; ask: string; alt: string; points: Point[] };

export const QUESTIONS: Question[] = [
  { topic: "Everyday", ask: "Why do wet clothes dry faster on a sunny day?", alt: "Washing on a line in sun and wind", points: [
    ["Heat gives the water energy", /heat|warm|hot|energy|temperature/],
    ["The water evaporates", /evapora|vapou?r|gas/],
    ["Moving air carries it away", /air|wind|breeze/],
  ] },
  { topic: "Science", ask: "What is diffusion?", alt: "Particles spreading across a box", points: [
    ["Particles move", /particle|molecule|substance/],
    ["From a higher concentration", /high/],
    ["To a lower concentration", /low/],
  ] },
  { topic: "Business", ask: "What is demand in economics?", alt: "A buyer, coins and a price tag", points: [
    ["Wanting a good or service", /want|desire|need|willing/],
    ["Being able to pay for it", /pay|afford|able|money/],
    ["At a given price and time", /price|time|period/],
  ] },
  { topic: "English", ask: "What is a metaphor?", alt: "A clock and a thief", points: [
    ["It compares two things", /compar/],
    ["It says one thing is another", /another|is a|as if it (is|was)|something else/],
    ["It does not use like or as", /without|not us|no like|like or as/],
  ] },
  { topic: "Computing", ask: "What does a web browser do?", alt: "A laptop talking to a server", points: [
    ["Asks a server for a page", /request|ask|server|fetch/],
    ["Receives the files", /receiv|download|file|html|gets/],
    ["Shows them as a page", /show|display|render|view/],
  ] },
];
