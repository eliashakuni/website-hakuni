// Measures MIN_POINTS for lib/generatePlane.ts. For each language and board size it scores
// BOARDS single random standard-mode boards (no retries) and takes the top-1.5% cut-off:
// the value at index floor(0.985 * (n - 1)) of the ascending scores. Writes the result to
// ../lib/data/min-points.json. The long-word mode doesn't use MIN_POINTS.
//
// Run with tsx, from anywhere: pnpm minpoints:project (repo root) or
// pnpm --filter scramble minpoints:generate. Optional argument: boards per cell.

import { writeFile } from "node:fs/promises";
import { availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";
import { isMainThread, parentPort, Worker } from "node:worker_threads";
import { BOARD_SIZES, type BoardSize } from "../lib/boardSizes";
import { randomPlanePoints } from "../lib/generatePlane";
import { LANGUAGES, type Language } from "../lib/languages";

const BOARDS = Number(process.argv[2] ?? 10_000);
const TOP_SHARE = 0.015;
// Boards per worker task. Small enough that the slow huge boards spread over all cores.
const CHUNK = 250;
const OUTPUT = fileURLToPath(new URL("../lib/data/min-points.json", import.meta.url));

interface Task {
  lang: Language;
  size: BoardSize;
  count: number;
}

function cutOff(points: number[]): number {
  const sorted = [...points].sort((a, b) => a - b);
  return sorted[Math.floor((1 - TOP_SHARE) * (sorted.length - 1))];
}

async function main() {
  if (!Number.isInteger(BOARDS) || BOARDS < 1) {
    throw new Error(`Boards per cell must be a positive integer, got ${process.argv[2]}`);
  }

  const tasks: Task[] = [];
  for (const size of BOARD_SIZES) {
    for (const lang of LANGUAGES) {
      for (let done = 0; done < BOARDS; done += CHUNK) {
        tasks.push({ lang, size, count: Math.min(CHUNK, BOARDS - done) });
      }
    }
  }
  const total = tasks.length;

  const scores = new Map<string, number[]>();
  const started = Date.now();
  let finished = 0;

  const runWorker = () =>
    new Promise<void>((resolve, reject) => {
      // Workers inherit process.execArgv, so they load TypeScript through tsx too.
      const worker = new Worker(new URL(import.meta.url));
      const next = () => {
        const task = tasks.shift();
        if (task) worker.postMessage(task);
        else void worker.terminate().then(() => resolve());
      };
      worker.on("message", ({ lang, size, points }: Task & { points: number[] }) => {
        const key = `${size}:${lang}`;
        scores.set(key, [...(scores.get(key) ?? []), ...points]);
        finished++;
        const seconds = Math.round((Date.now() - started) / 1000);
        process.stdout.write(`\r${finished}/${total} chunks, ${seconds} s`);
        next();
      });
      worker.on("error", reject);
      next();
    });

  const workers = Math.min(availableParallelism(), total);
  console.log(`${BOARDS} boards per cell, ${workers} workers`);
  await Promise.all(Array.from({ length: workers }, runWorker));
  process.stdout.write("\n");

  const result = Object.fromEntries(
    BOARD_SIZES.map((size) => [
      size,
      Object.fromEntries(LANGUAGES.map((lang) => [lang, cutOff(scores.get(`${size}:${lang}`)!)])),
    ]),
  ) as Record<BoardSize, Record<Language, number>>;

  console.table(result);
  await writeFile(OUTPUT, JSON.stringify(result, null, 2) + "\n");
  console.log(`Wrote ${OUTPUT}`);
}

if (isMainThread) {
  main().catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  });
} else {
  parentPort!.on("message", async ({ lang, size, count }: Task) => {
    const points: number[] = [];
    for (let i = 0; i < count; i++) points.push(await randomPlanePoints(lang, size));
    parentPort!.postMessage({ lang, size, points });
  });
}
