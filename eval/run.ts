import "dotenv/config";
import { readdir, readFile } from "node:fs/promises";
import { answerCost } from "@/server/ai-config";
import { DONT_KNOW, streamAnswer } from "@/server/answer";
import { db } from "@/server/db";
import { addDocument } from "@/server/documents";
import { MAX_PASSAGES, searchPassages } from "@/server/search";
import questions from "./questions.json";

// Runs every question through the same code as the app and prints a report.
// It calls the paid APIs. Set the keys in .env first.

const USER_ID = "eval-user";
const DOCS_FOLDER = new URL("./sample-docs/", import.meta.url);

async function ask(question: string) {
  const startedAt = performance.now();
  const sources = await searchPassages(USER_ID, question);

  let text = "";
  let firstTextMs = 0;
  const answer = streamAnswer(question, sources);
  let next = await answer.next();
  while (!next.done) {
    if (next.value.type === "error") throw new Error(next.value.message);
    if (next.value.type === "text") {
      firstTextMs ||= performance.now() - startedAt;
      text += next.value.text;
    }
    next = await answer.next();
  }
  return { sources, text, firstTextMs, totalMs: performance.now() - startedAt, cost: answerCost(next.value) };
}

const saidDontKnow = (text: string) => text.trim() === DONT_KNOW;
const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
const seconds = (values: number[]) => `${(average(values) / 1000).toFixed(2)} s`;

async function main() {
  await db.user.deleteMany({ where: { id: USER_ID } });
  await db.user.create({ data: { id: USER_ID, name: "Evaluation", email: "eval@example.com" } });
  for (const filename of await readdir(DOCS_FOLDER)) {
    await addDocument(USER_ID, filename, new Uint8Array(await readFile(new URL(filename, DOCS_FOLDER))));
  }

  const results = [];
  let foundFirst = 0;
  let found = 0;
  let wronglyUnknown = 0;
  for (const { question, file, passage } of questions.answerable) {
    const result = await ask(question);
    const rank = result.sources.findIndex((item) => item.filename === file && item.content.includes(passage));
    if (rank === 0) foundFirst++;
    if (rank !== -1) found++;
    if (saidDontKnow(result.text)) wronglyUnknown++;
    results.push(result);
    console.log(`${rank === -1 ? "MISSED" : `rank ${rank + 1}`}  ${question}\n        ${result.text.trim()}`);
  }

  let correctlyUnknown = 0;
  for (const question of questions.unanswerable) {
    const result = await ask(question);
    if (saidDontKnow(result.text)) correctlyUnknown++;
    results.push(result);
    console.log(`no answer expected  ${question}\n        ${result.text.trim()}`);
  }

  const answerable = questions.answerable.length;
  console.log(`
| Measure | Result |
|---|---|
| Expected source ranked first | ${foundFirst} of ${answerable} |
| Expected source in the top ${MAX_PASSAGES} | ${found} of ${answerable} |
| Said "I don't know" when the answer was there | ${wronglyUnknown} of ${answerable} |
| Said "I don't know" when it should | ${correctlyUnknown} of ${questions.unanswerable.length} |
| Average time to first words | ${seconds(results.map((result) => result.firstTextMs))} |
| Average time to full answer | ${seconds(results.map((result) => result.totalMs))} |
| Average answer cost | $${average(results.map((result) => result.cost)).toFixed(4)} |`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.user.deleteMany({ where: { id: USER_ID } });
    await db.$disconnect();
  });
