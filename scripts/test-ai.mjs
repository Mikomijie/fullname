// One small request to check the Groq key works.
import { askJson } from "../lib/llm.ts";

const reply = await askJson({
  system: "Answer in one short sentence.",
  user: "What is osmosis?",
  name: "answer",
  schema: { type: "object", properties: { answer: { type: "string" } }, required: ["answer"], additionalProperties: false },
  maxTokens: 500,
});
console.log(reply);
